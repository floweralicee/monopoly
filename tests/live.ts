import assert from 'node:assert/strict'
import test from 'node:test'
import { randomBytes } from 'node:crypto'
import ReconnectingWebSocket from 'partysocket/ws'
import type { View } from '../party/game'
import { tokens, type Action } from '../src/rules'

const room = Array.from(randomBytes(4), n => String.fromCharCode(65 + n % 26)).join('')
const host = process.env.TEST_HOST || 'localhost:5173'
const endpoint = process.env.GAME_URL
  ? `wss://${new URL(process.env.GAME_URL).host}/api/ws?room=${room}`
  : `ws://${host}/parties/main/${room}`
const clients: ReconnectingWebSocket[] = []
function seat(create: boolean, key = randomBytes(16).toString('hex')) {
  const ws = new ReconnectingWebSocket(endpoint)
  clients.push(ws)
  let latest: View | undefined
  ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', create, key }))
  ws.onmessage = event => {
    const { state, error } = JSON.parse(event.data)
    assert(!error, error)
    latest = state
  }
  return {
    key, ws, send: (action: Action) => ws.send(JSON.stringify(action)),
    wait: async (predicate: (s: View) => boolean) => {
      const start = Date.now()
      while (!latest || !predicate(latest)) {
        if (Date.now() - start > 24000) throw Error(`Timeout in ${latest?.phase ?? 'connection'}`)
        await new Promise(resolve => setTimeout(resolve, 40))
      }
      return latest
    },
  }
}

test('four live players and a mid-turn host reconnect', async t => {
  t.after(() => clients.forEach(c => c.close()))
  const a = seat(true)
  await a.wait(s => s.host)
  const players = [a, seat(false), seat(false), seat(false)]
  await Promise.all(players.map(async (p, i) => {
    await p.wait(() => true)
    p.send({ type: 'join', token: tokens[i], name: `Friend ${i}` })
    await p.wait(s => !!s.me)
    p.send({ type: 'submit', cards: Array.from({ length: 5 }, (_, j) => `Story ${i}.${j}`) })
  }))
  const lobby = await a.wait(s => s.players.length === players.length && s.players.every(p => p.ready))
  assert.equal(lobby.moderation.length, 20)
  a.send({ type: 'start' })
  // The first roll can land on the Waymo. Keep rolling until there is a card.
  let turn = 1
  while (true) {
    const states = await Promise.all(players.map(p => p.wait(s => s.turn === turn && s.phase === 'roll')))
    const roller = players[states.findIndex(s => s.me === s.players[s.active].id)]
    roller.send({ type: 'roll', turn })
    await players[0].wait(s => s.phase === 'move')
    if (turn === 1) a.ws.close()
    const state = await players[1].wait(s => s.turn === turn && ['result', 'guess'].includes(s.phase))
    assert(!state.card?.author && !state.moderation.length && !state.mine.length)
    if (turn === 1) {
      players[0] = seat(false, a.key)
      assert.equal((await players[0].wait(s => !!s.me)).me, lobby.me)
    }
    if (state.phase === 'guess') break
    // Multiple consecutive skipped turns are possible.
    turn = (await players[1].wait(s => s.phase === 'roll' && s.turn > turn)).turn
  }
  const views = await Promise.all(players.map(p => p.wait(s => s.phase === 'guess')))
  const author = views.find(v => v.card?.yours)!.me!
  for (const [i, v] of views.entries()) {
    if (v.me !== author) players[i].send({ type: 'guess', turn, id: author })
  }
  const writer = players[views.findIndex(v => v.me === author)]
  await writer.wait(s => s.count === 3)
  writer.send({ type: 'reveal', turn })
  const revealed = await players[0].wait(s => s.phase === 'reveal')
  assert.equal(revealed.card?.author, author)
  assert(Object.values(revealed.guesses!).every(id => id === author))
  players[1].send({ type: 'next', turn })
  await Promise.all(players.map(p => p.wait(s => s.turn === turn + 1)))
})

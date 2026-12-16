import assert from 'node:assert/strict'
import test from 'node:test'
import { randomBytes } from 'node:crypto'
import PartySocket from 'partysocket'
import type { View } from '../party/game'
import { tokens, type Action } from '../src/rules'

const room = Array.from(randomBytes(4), n => String.fromCharCode(65 + n % 26)).join('')
const host = process.env.TEST_HOST || 'localhost:5173'
const clients: PartySocket[] = []
function seat(create: boolean, key = randomBytes(16).toString('hex')) {
  const ws = new PartySocket({ host, room, protocol: 'ws' })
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
    p.send({ type: 'submit', cards: { Magical: [`gold ${i}`], Embarrassing: [`red ${i}`], Normal: [`blue ${i}`] } })
  }))
  const lobby = await a.wait(s => s.players.length === players.length && s.players.every(p => p.ready))
  assert.equal(lobby.moderation.length, 12)
  a.send({ type: 'start', laps: 2 })
  const states = await Promise.all(players.map(p => p.wait(s => s.phase === 'roll')))
  const roller = players[states.findIndex(s => s.me === s.players[s.active].id)]
  roller.send({ type: 'roll', turn: 1 })
  await a.wait(s => s.phase === 'move')
  a.ws.close()
  let state = await players[1].wait(s => ['result', 'guess'].includes(s.phase))
  assert(!state.card?.author && !state.moderation.length && !state.mine.length)
  players[0] = seat(false, a.key)
  assert.equal((await players[0].wait(s => !!s.me)).me, lobby.me)
  if (state.phase === 'guess') {
    const views = await Promise.all(players.map(p => p.wait(s => s.phase === 'guess')))
    const author = views.find(v => v.card?.yours)!.me!
    for (const [i, v] of views.entries()) {
      if (v.me !== author) players[i].send({ type: 'guess', turn: v.turn, id: author })
    }
    state = await players[0].wait(s => s.phase === 'reveal')
    assert.equal(state.card?.author, author)
    players[0].send({ type: 'react', turn: state.turn, emoji: '🔥' })
    await players[1].wait(s => s.reacts[lobby.me!] === '🔥')
  }
  await Promise.all(players.map(p => p.wait(s => s.turn === 2)))
  console.log(`Four seats synced via ${host}: lobby, start, roll, ${state.phase}, host rejoin and alarm advance passed.`)
})

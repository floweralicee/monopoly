import assert from 'node:assert/strict'
import test from 'node:test'
import { randomBytes } from 'node:crypto'
import ReconnectingWebSocket from 'partysocket/ws'
import type { View } from '../party/game'
import { rules, tokens, type Action } from '../src/rules'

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

test('four live players, host reconnect and nonblocking story bonuses', async t => {
  t.after(() => clients.forEach(c => c.close()))
  const a = seat(true)
  await a.wait(s => s.host)
  const players = [a, seat(false), seat(false), seat(false)]
  await Promise.all(players.map(async (p, i) => {
    await p.wait(() => true)
    p.send({ type: 'join', token: tokens[i], name: `Friend ${i}` })
    await p.wait(s => s.players.some(player => player.id === s.me && player.choosingStories))
    p.send({ type: 'submit', cards: i === 3 ? ['We took the last ferry'] : [] })
  }))
  const lobby = await a.wait(s => s.players.length === players.length && s.players.every(p => !p.choosingStories))
  assert.equal(lobby.moderation.length, 1)
  a.send({ type: 'start' })
  const states = await Promise.all(players.map(p => p.wait(s => s.phase === 'roll')))
  const index = states.findIndex(s => s.me === s.players[s.active].id)
  players[index].send({ type: 'roll', turn: 1 })
  await players[0].wait(s => s.phase === 'move')
  a.ws.close()
  players[0] = seat(false, a.key)
  const landing = await players[0].wait(s => s.phase === 'land')
  assert.equal(landing.me, lobby.me)
  assert(!landing.story)
  if (landing.available) {
    players[index].send({ type: 'buy', turn: 1 })
    await Promise.all(players.map(p => p.wait(s => !!s.properties[landing.landed])))
  }
  players[index].send({ type: 'end', turn: 1 })
  const next = await Promise.all(players.map(p => p.wait(s => s.phase === 'roll' && s.turn === 2)))
  assert(!next[3].bonus)
  const storyId = next[0].bonus!.id
  const before = next[0].players.find(p => p.id === lobby.me)!.cash
  players[0].send({ type: 'guessStory', storyId, author: next[3].me! })
  players[1].send({ type: 'guessStory', storyId, author: next[2].me! })
  players[2].send({ type: 'dismissStory', storyId })
  const paid = await players[0].wait(s => !!s.bonus?.result)
  assert(paid.bonus?.result?.correct)
  assert.equal(paid.players.find(p => p.id === lobby.me)!.cash, before + rules.storyBonus)
  assert.equal((await players[1].wait(s => !!s.bonus?.result)).bonus?.result?.correct, false)
  await players[2].wait(s => !s.bonus)
})

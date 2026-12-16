import assert from 'node:assert/strict'
import test from 'node:test'
import { act, create, GameError, tick, view } from '../party/game'
import { rules, tiles, tokens } from '../src/rules'

const host = 'private-seat-0'
const cards = { Magical: ['a'], Embarrassing: ['b'], Normal: ['c'] }

function lobby(size = 3) {
  const game = create(host, 0)
  for (let i = 0; i < size; i++) {
    const key = `private-seat-${i}`
    act(game, key, { type: 'join', name: `Player ${i}`, token: tokens[i] }, 1)
    act(game, key, { type: 'submit', cards }, 2)
  }
  return game
}

function start(size = 3, laps = 2) {
  const game = lobby(size)
  act(game, host, { type: 'start', laps }, 3)
  return game
}

function land(game: ReturnType<typeof start>, target: number, from = target - 1) {
  const player = game.players[game.active]
  player.position = (from + tiles.length) % tiles.length
  game.landed = target
  game.phase = 'move'
  tick(game, game.deadline)
  return player
}

test('players, submissions, host moderation and readiness are enforced server-side', () => {
  const g = lobby()
  const guest = g.players[1]
  const begin = { type: 'start', laps: 2 } as const
  assert.throws(() => act(g, guest.key, begin, 3), GameError)
  assert.throws(() => act(g, host, { ...begin, laps: 1 }, 3), GameError)
  for (const Normal of [[], ['   '], ['x'.repeat(141)], ['1','2','3','4']]) {
    assert.throws(() => act(g, guest.key, { type: 'submit', cards: { ...cards, Normal } }, 3), GameError)
  }
  const id = g.cards.find(c => c.author === guest.id)!.id
  assert.throws(() => act(g, guest.key, { type: 'delete', id }, 3), GameError)
  act(g, host, { type: 'delete', id }, 3)
  assert.equal(view(g, guest.key, 3).players[1].ready, false)
  assert.throws(() => act(g, host, begin, 4), GameError)
  act(g, host, { type: 'remove', id: guest.id }, 4)
  assert.equal(g.cards.length, 6)
  assert.throws(() => act(g, host, begin, 4), GameError)
  assert.throws(() => act(lobby(8), 'extra', { type: 'join', token: tokens[9], name: 'Ninth' }, 1), GameError)
})

test('no seat keys, deck, votes or author ID go out during a guess, including to the host', () => {
  const g = start()
  const roller = land(g, 1)
  const author = g.players.find(p => p.id === g.card!.author)!
  assert.notEqual(author, roller)
  const other = g.players.find(p => p !== author && p !== roller)!
  const guess = { type: 'guess', turn: g.turn, id: author.id } as const
  assert.throws(() => act(g, author.key, { ...guess, id: other.id }, 9), GameError)
  act(g, roller.key, guess, 10)
  assert.throws(() => act(g, roller.key, guess, 11), GameError)
  for (const p of g.players) {
    const state = view(g, p.key, 11)
    assert.equal(state.card?.author, undefined)
    assert.equal(state.card?.yours, p === author)
    assert.equal(state.guesses, undefined)
    assert.equal(state.mine.length + state.moderation.length, 0)
    assert(!JSON.stringify(state).includes('private-seat'))
  }
  act(g, other.key, { ...guess, id: roller.id }, 12)
  assert.equal(g.phase, 'reveal')
  assert.equal(view(g, host, 12).card?.author, author.id)
  assert.equal(roller.points, 600)
  assert.equal(roller.correct, 1)
  assert.equal(author.points, 550)
  assert.equal(author.fooled, 1)
  assert.equal(other.points, 500)
  const reaction = { type: 'react', turn: g.turn, emoji: '💀' } as const
  act(g, other.key, reaction, 13)
  assert.throws(() => act(g, other.key, reaction, 14), GameError)
  g.players.forEach(p => p.laps = g.laps)
  tick(g, g.deadline)
  const recap = view(g, host, g.ended).recap!
  assert.equal(recap.played, 1)
  assert.equal(recap.most?.author, author.id)
  assert.equal(recap.shame?.shame, 1)
})

test('only the active player can roll; timeouts neither stall nor count as wrong guesses', () => {
  const g = start()
  const roll = { type: 'roll', turn: g.turn } as const
  assert.throws(() => act(g, g.players[1].key, roll, 5), GameError)
  tick(g, g.deadline)
  assert.equal(g.phase, 'move')
  assert.throws(() => act(g, g.players[0].key, roll, 6), GameError)
  land(g, 14)
  tick(g, g.deadline)
  assert.equal(g.phase, 'reveal')
  assert(g.players.every(p => p.points === rules.initial))
  tick(g, g.deadline)
  assert.equal(g.active, 1)
  assert.throws(() => act(g, g.players[1].key, roll, g.deadline - 1), GameError)
})

test('all 24 spaces resolve with the correct draw or non-card outcome', () => {
  const expected = ['-', 'E', 'E', '*', '-', 'N', 'E', 'E', 'M', 'N', 'N', 'N',
    '-', 'N', 'M', '*', '-', 'N', '-', 'M', 'M', 'N', 'N', 'N']
  expected.forEach((deck, i) => {
    const g = start()
    const p = land(g, i)
    if (deck === '*') assert(g.card)
    else assert.equal(g.card?.deck[0] ?? '-', deck, tiles[i][0])
    assert.equal(p.position, ({ 5: 11, 11: 17, 17: 23, 18: 6, 23: 5 } as Record<number, number>)[i] ?? i)
    assert.equal(p.laps, i === 0 || i === 23 ? 1 : 0)
    assert.equal(p.points, 500 + (({ 0: 200, 4: -100, 10: -50, 12: 50, 16: -50, 22: -50, 23: 200 } as Record<number, number>)[i] ?? 0))
  })
  const g = start()
  assert.equal(land(g, 2, 22).points, 700)
  g.players[0].points = 1300
  assert.equal(land(g, 16).points, 1170)
  g.players[0].points = 20
  assert.equal(land(g, 4).points, 0)
})

test('Waymo skips exactly one turn and never credits a lap for moving back', () => {
  const g = start()
  const stuck = land(g, 18)
  assert.equal(stuck.position, 6)
  assert(stuck.skip)
  tick(g, g.deadline)
  for (let i = 1; i < 3; i++) {
    land(g, 12)
    tick(g, g.deadline)
  }
  assert.equal(g.phase, 'result')
  assert.equal(g.active, 0)
  assert(!stuck.skip)
  assert.equal(stuck.laps, 0)
  tick(g, g.deadline)
  assert.equal(g.active, 1)
})

test('decks cycle through eligible cards before repeating', () => {
  const g = start()
  const draws = Array.from({ length: 6 }, () => {
    const p = land(g, 1)
    assert.notEqual(g.card!.author, p.id)
    return g.card!.id
  })
  assert.equal(new Set(draws).size, 2)
  for (const n of [0, 2, 4]) assert.notEqual(draws[n], draws[n + 1])
})

for (const [size, laps] of [[3,2], [4,3], [8,4]]) {
  test(`${size} players finish ${laps} laps on server deadlines alone`, () => {
    const g = start(size, laps)
    for (let i = 0; i < 10000 && g.phase !== 'done'; i++) {
      assert(g.deadline > 0)
      if (g.phase === 'roll') assert(g.players[g.active].laps < laps)
      if (g.phase === 'guess') assert.notEqual(g.players[g.active].id, g.card!.author)
      tick(g, g.deadline)
      assert(g.players.every(p => p.points >= 0))
    }
    assert.equal(g.phase, 'done')
    assert(g.players.every(p => p.laps === laps))
    assert(view(g, host, g.ended).recap!.duration > 0)
  })
}

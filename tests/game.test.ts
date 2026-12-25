import assert from 'node:assert/strict'
import test from 'node:test'
import { act, create, GameError, tick, view } from '../party/game'
import { rules, tiles, tokens } from '../src/rules'

const host = 'private-seat-0'
const cards = ['a', 'b', 'c']

function lobby(size = 3) {
  const game = create(host, 0)
  for (let i = 0; i < size; i++) {
    const key = `private-seat-${i}`
    act(game, key, { type: 'join', name: `Player ${i}`, token: tokens[i] }, 1)
    act(game, key, { type: 'submit', cards }, 2)
  }
  return game
}

function start(size = 3) {
  const game = lobby(size)
  act(game, host, { type: 'start' }, 3)
  return game
}

function land(game: ReturnType<typeof start>, target: number, from = target - 1) {
  const player = game.players[game.active]
  player.position = (from + tiles.length) % tiles.length
  game.landed = target
  game.phase = 'move'
  game.deadline = 100
  tick(game, game.deadline)
  return player
}

test('players, submissions, host moderation and readiness are enforced server-side', () => {
  const g = lobby()
  const guest = g.players[1]
  const begin = { type: 'start' } as const
  assert.throws(() => act(g, guest.key, begin, 3), GameError)
  for (const invalid of [[], cards.slice(1), [...cards, 'extra'], [...cards.slice(1), '   '], [...cards.slice(1), 'x'.repeat(141)]]) {
    assert.throws(() => act(g, guest.key, { type: 'submit', cards: invalid }, 3), GameError)
  }
  assert.equal(g.cards.length, 9)
  assert.equal(g.cards.filter(c => c.deck === 'gold').length, 6)
  assert.equal(g.cards.filter(c => c.deck === 'red').length, 3)
  const id = g.cards.find(c => c.author === guest.id)!.id
  assert.throws(() => act(g, guest.key, { type: 'delete', id }, 3), GameError)
  act(g, host, { type: 'delete', id }, 3)
  assert.equal(view(g, guest.key, 3).players[1].ready, false)
  assert.throws(() => act(g, host, begin, 4), GameError)
  act(g, host, { type: 'remove', id: guest.id }, 4)
  assert.equal(g.cards.length, 6)
  assert.throws(() => act(lobby(1), host, begin, 4), GameError)
  act(g, host, begin, 4)
  assert.equal(g.phase, 'roll')
  assert.throws(() => act(lobby(8), 'extra', { type: 'join', token: tokens[9], name: 'Ninth' }, 1), GameError)
})

test('an older lobby keeps the right stories for review until the player saves three', () => {
  const g = lobby(2)
  const red = g.cards[2]
  red.slot = 4
  g.cards.push({ ...red, id: 'old-gold', slot: 2, deck: 'gold', text: 'Retired highlight' },
    { ...red, id: 'old-red', slot: 3, text: 'Retired mishap' })
  const state = view(g, host, 3)
  assert.equal(state.players[0].ready, false)
  assert.deepEqual(state.mine.filter(c => c.slot !== null).map(c => c.text), cards)
  assert.equal(state.mine.find(c => c.slot === 2)?.text, 'c')
  assert.throws(() => act(g, host, { type: 'start' }, 4), GameError)
  act(g, host, { type: 'submit', cards }, 5)
  act(g, host, { type: 'start' }, 6)
  assert.equal(g.cards.length, 6)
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
  const reveal = { type: 'reveal', turn: g.turn } as const
  assert.throws(() => act(g, author.key, reveal, 11), GameError)
  act(g, other.key, { ...guess, id: roller.id }, 12)
  assert.equal(g.phase, 'guess')
  assert.throws(() => act(g, other.key, reveal, 13), GameError)
  act(g, author.key, reveal, 14)
  assert.equal(g.phase, 'reveal')
  const shown = view(g, host, 15)
  assert.equal(shown.card?.author, author.id)
  assert.deepEqual(shown.guesses, { [roller.id]: author.id, [other.id]: roller.id })
  tick(g, 50000)
  assert.equal(g.phase, 'reveal')
  const next = { type: 'next', turn: g.turn } as const
  act(g, other.key, next, 50001)
  assert.equal(g.turn, 2)
  assert.throws(() => act(g, roller.key, next, 50002), GameError)
})

test('only the active player can roll and a room expires after 24 hours', () => {
  const g = start()
  const roll = { type: 'roll', turn: g.turn } as const
  assert.throws(() => act(g, g.players[1].key, roll, 5), GameError)
  assert.equal(g.expires, rules.lifetime)
  assert.throws(() => act(g, g.players[0].key, roll, g.expires), GameError)
  act(g, g.players[0].key, roll, 5)
  assert.equal(g.phase, 'move')
  assert.throws(() => act(g, g.players[0].key, roll, 6), GameError)
  tick(g, g.deadline - 1)
  assert.equal(g.phase, 'move')
})

test('every space resolves its deck or special effect and crossing Demo Day records a lap', () => {
  const expected = '-grgr-grgggrgrggrggr'
  assert.equal(tiles.length, expected.length)
  Array.from(expected).forEach((deck, i) => {
    const g = start()
    const p = land(g, i)
    assert.equal(g.card?.deck[0] ?? '-', deck, tiles[i][0])
    assert.equal(p.position, i)
    assert.equal(p.laps, i === 0 ? 1 : 0)
    assert.equal(p.skip, i === 5)
  })
  assert.equal(land(start(), 2, 18).laps, 1)
})

test('Waymo skips exactly the next turn', () => {
  const g = start()
  const stuck = land(g, 5)
  assert(stuck.skip)
  tick(g, g.deadline)
  for (let i = 0; i < 2; i++) {
    for (let player = 1; player < 3; player++) {
      assert.equal(g.active, player)
      land(g, 0)
      tick(g, g.deadline)
    }
    assert.equal(g.active, 0)
    assert.equal(g.phase, i === 0 ? 'result' : 'roll')
    assert(!stuck.skip)
    tick(g, g.deadline)
  }
})

test('fall back across colors and pass when only the roller’s cards remain', () => {
  const g = start()
  const roller = g.players[0]
  g.cards = g.cards.filter(c => c.deck === 'red' || c.author === roller.id)
  land(g, 1)
  assert.equal(g.card?.deck, 'red')
  assert.notEqual(g.card?.author, roller.id)
  const last = start()
  last.cards = last.cards.filter(c => c.author === last.players[0].id && c.deck === 'red')
  land(last, 1)
  assert.equal(last.phase, 'result')
  assert.equal(last.cards.length, 1)
  tick(last, last.deadline)
  land(last, 1)
  assert.equal(last.card?.deck, 'red')
})

for (const size of [2, 3, 4, 8]) {
  test(`${size} players tell every story exactly once`, () => {
    const g = start(size)
    const seen = new Set<string>()
    for (let i = 0; i < 500 && g.phase !== 'done'; i++) {
      const turn = g.turn
      const active = g.players[g.active]
      switch (g.phase) {
        case 'roll':
          act(g, active.key, { type: 'roll', turn }, i)
          break
        case 'move': case 'result':
          tick(g, g.deadline)
          break
        case 'guess': {
          const card = g.card!
          assert(!seen.has(card.id))
          seen.add(card.id)
          assert.notEqual(active.id, card.author)
          for (const p of g.players) {
            if (p.id !== card.author) act(g, p.key, { type: 'guess', turn, id: card.author }, i)
          }
          act(g, g.players.find(p => p.id === card.author)!.key, { type: 'reveal', turn }, i)
          break
        }
        case 'reveal':
          act(g, host, { type: 'next', turn }, i)
          break
      }
    }
    assert.equal(g.phase, 'done')
    assert.equal(seen.size, size * cards.length)
    assert.equal(g.cards.length, 0)
  })
}

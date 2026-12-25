import assert from 'node:assert/strict'
import test from 'node:test'
import { act, create, GameError, tick, view } from '../party/game'
import { prices, rent, rules, tiles, tokens } from '../src/rules'

const host = 'private-seat-0'
function lobby(size = 2) {
  const g = create(host, 0)
  for (let i = 0; i < size; i++) {
    act(g, `private-seat-${i}`, { type: 'join', name: `Player ${i}`, token: tokens[i] }, 1)
    act(g, `private-seat-${i}`, { type: 'submit', cards: [] }, 2)
  }
  return g
}
function start(size = 2) {
  const g = lobby(size)
  act(g, host, { type: 'start' }, 3)
  return g
}
function land(g: ReturnType<typeof create>, i: number) {
  g.phase = 'move'
  g.landed = i
  g.deadline = 100
  tick(g, 100)
}

test('the host waits for each player to save or skip without requiring a story', () => {
  const g = lobby(1)
  act(g, 'guest', { type: 'join', name: 'Sam', token: tokens[1] }, 3)
  assert.equal(view(g, 'guest', 4).players[1].choosingStories, true)
  assert.throws(() => act(g, host, { type: 'start' }, 5), /save or skip/)
  act(g, 'guest', { type: 'submit', cards: [] }, 6)
  assert.equal(view(g, 'guest', 7).players[1].choosingStories, false)
  act(g, host, { type: 'start' }, 8)
  assert.equal(g.phase, 'roll')
})

test('two can start after skipping, only the host starts, capacity is eight', () => {
  const g = lobby()
  assert.throws(() => act(lobby(1), host, { type: 'start' }, 2), GameError)
  assert.throws(() => act(g, g.players[1].key, { type: 'start' }, 2), GameError)
  assert.throws(() => act(lobby(8), 'extra', { type: 'join', token: tokens[0], name: 'Ninth' }, 1), GameError)
  act(g, host, { type: 'start' }, 3)
  assert.equal(g.phase, 'roll')
  assert.equal(g.cards.length, 0)
  assert.equal(g.round, 1)
  assert(!JSON.stringify(view(g, host, 4)).includes('private-seat'))
})

test('players reserve distinct colors and free them on removal', () => {
  const g = lobby()
  assert.equal(new Set(tokens).size, rules.maxPlayers)
  const join = { type: 'join', name: 'Mira', token: tokens[1] } as const
  assert.throws(() => act(g, 'third', join, 2), GameError)
  assert.throws(() => act(g, 'third', { ...join, token: 'invalid' }, 2), GameError)
  act(g, host, { type: 'remove', id: g.players[1].id }, 2)
  act(g, 'third', join, 3)
  assert.equal(g.players[1].token, tokens[1])
})

test('optional stories are private until shown with author, without an extra turn phase', () => {
  const g = lobby()
  const guest = g.players[1]
  for (const cards of [['a','b','c','d'], ['x'.repeat(141)]]) {
    assert.throws(() => act(g, host, { type: 'submit', cards }, 3), GameError)
  }
  act(g, host, { type: 'submit', cards: ['a'] }, 3)
  act(g, host, { type: 'submit', cards: [] }, 3)
  act(g, guest.key, { type: 'submit', cards: ['', 'Whales', 'Oops'] }, 3)
  const id = g.cards[1].id
  assert.throws(() => act(g, guest.key, { type: 'delete', id }, 3), GameError)
  act(g, host, { type: 'delete', id }, 3)
  act(g, host, { type: 'start' }, 3)
  assert(!JSON.stringify(view(g, host, 4)).includes('Whales'))
  land(g, 1)
  assert.deepEqual(view(g, host, 5).story, { author: guest.id, text: 'Whales' })
  assert.equal(g.phase, 'land')
  act(g, g.players[0].key, { type: 'end', turn: 1 }, 6)
  assert(!g.story)
  assert.equal(g.phase, 'roll')
  assert.equal(g.cards.length, 0)
})

test('only active player can roll, buy and end, no duplicate or expired actions', () => {
  const g = start()
  const [p, q] = g.players
  const roll = { type: 'roll', turn: 1 } as const
  assert.throws(() => act(g, q.key, roll, 4), GameError)
  assert.throws(() => act(g, p.key, roll, g.expires), GameError)
  act(g, p.key, roll, 4)
  assert.throws(() => act(g, p.key, roll, 4), GameError)
  tick(g, g.deadline - 1)
  assert.equal(g.phase, 'move')
  land(g, 1)
  const buy = { type: 'buy', turn: 1 } as const
  assert.throws(() => act(g, q.key, buy, 5), GameError)
  act(g, p.key, buy, 5)
  assert.equal(p.cash, rules.cash - prices[1])
  assert.throws(() => act(g, p.key, buy, 6), GameError)
  assert.throws(() => act(g, q.key, { type: 'end', turn: 1 }, 6), GameError)
  act(g, p.key, { type: 'end', turn: 1 }, 6)
  assert.throws(() => act(g, q.key, roll, 7), GameError)
})

test('all spaces resolve, crossing Demo Day pays, Waymo charges, passing is free', () => {
  tiles.forEach((_, i) => {
    const g = start()
    const p = g.players[0]
    p.position = (i + tiles.length - 1) % tiles.length
    land(g, i)
    assert.equal(g.available, !!prices[i])
    assert.equal(p.cash, rules.cash + (i === 0 ? rules.lap : i === 5 ? -rules.fare : 0))
    act(g, p.key, { type: 'end', turn: 1 }, 6)
    assert(g.properties.every(x => !x))
  })
  const g = start()
  g.players[0].position = 18
  land(g, 2)
  assert.equal(g.players[0].cash, rules.cash + rules.lap)
})

test('upgrades add rent, transfers balance, bank sale returns half cost', () => {
  const g = start()
  const [a, b] = g.players
  land(g, 2)
  act(g, a.key, { type: 'buy', turn: 1 }, 5)
  const improve = { type: 'upgrade', tile: 2, turn: 1 } as const
  act(g, a.key, improve, 5)
  act(g, a.key, improve, 5)
  assert.throws(() => act(g, a.key, improve, 5), GameError)
  assert.equal(view(g, host, 5).players[0].worth, rules.cash)
  act(g, a.key, { type: 'end', turn: 1 }, 6)
  land(g, 2)
  assert.equal(b.cash, rules.cash - rent(2, 2))
  assert.equal(a.cash, rules.cash - prices[2] - 2 * rules.upgrade + rent(2, 2))
  assert.throws(() => act(g, b.key, { type: 'sell', tile: 2, turn: 2 }, 6), GameError)
  act(g, b.key, { type: 'end', turn: 2 }, 6)
  act(g, a.key, { type: 'sell', tile: 2, turn: 3 }, 7)
  assert.equal(a.cash, rules.cash + rent(2, 2) - prices[2] / 2 - rules.upgrade)
  assert.equal(g.properties[2], null)
})

test('offers require seller consent, can be canceled, and cannot be replayed', () => {
  const g = start(3)
  const [buyer, seller, other] = g.players
  g.properties[7] = { owner: seller.id, level: 1 }
  const offer = { type: 'offer', amount: 240, tile: 7, turn: 1 } as const
  for (const amount of [0, -1, 1.1, 9999]) assert.throws(() => act(g, buyer.key, { ...offer, amount }, 5), GameError)
  act(g, buyer.key, offer, 5)
  const accept = { type: 'accept', turn: 1, id: g.offer!.id } as const
  assert.throws(() => act(g, other.key, accept, 5), GameError)
  assert.throws(() => act(g, buyer.key, { type: 'roll', turn: 1 }, 5), GameError)
  act(g, buyer.key, { ...accept, type: 'cancel' }, 5)
  act(g, buyer.key, offer, 5)
  assert.throws(() => act(g, seller.key, accept, 5), GameError)
  act(g, seller.key, { ...accept, type: 'decline', id: g.offer!.id }, 5)
  act(g, buyer.key, offer, 5)
  act(g, seller.key, { ...accept, id: g.offer!.id }, 5)
  assert.deepEqual(g.properties[7], { owner: buyer.id, level: 1 })
  assert.equal(buyer.cash, rules.cash - 240)
  assert.equal(seller.cash, rules.cash + 240)
})

test('sell cheapest holdings first, eliminate only on shortfall, last survivor wins', () => {
  const g = start()
  const [a, b] = g.players
  a.cash = 0
  g.properties[1] = { owner: a.id, level: 0 }
  g.properties[2] = { owner: a.id, level: 0 }
  land(g, 5)
  assert.equal(g.properties[2], null)
  assert.equal(a.cash, prices[2] / 2 - rules.fare)
  assert(!a.out)
  g.properties[6] = { owner: b.id, level: 2 }
  land(g, 6)
  assert(a.out)
  assert.equal(a.cash, 0)
  assert.equal(b.cash, rules.cash + 90)
  tick(g, g.deadline)
  assert.equal(g.phase, 'done')
})

for (const size of [2, 3, 4, 8]) {
  test(`${size} players finish without stories after equal rounds`, () => {
    const g = start(size)
    for (let i = 0; i < rules.rounds * size; i++) {
      const p = g.players[g.active]
      assert.equal(g.round, Math.floor(i / size) + 1)
      act(g, p.key, { type: 'roll', turn: g.turn }, 10)
      tick(g, g.deadline)
      act(g, p.key, { type: 'end', turn: g.turn }, 12)
    }
    assert.equal(g.phase, 'done')
  })
}

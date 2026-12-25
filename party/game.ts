import { prices, prompts, rent, rules, tiles, tokens, value, type Action, type Deck, type Property } from '../src/rules.js'

type Player = {
  key: string; id: string; name: string; token: string
  position: number; cash: number; out: boolean; choosingStories: boolean
}
type Story = { id: string; author: string; deck: Deck; slot: number; text: string }
type Game = {
  host: string; expires: number; phase: 'lobby' | 'roll' | 'move' | 'land' | 'done'; deadline: number
  players: Player[]; cards: Story[]; story?: Story
  bonusStories?: Story[]
  progress?: Record<string, { index: number; guess?: string }>
  active: number; turn: number; round: number; die: number; landed: number; note: string
  properties: (Property | null)[]
  offer?: { id: string; tile: number; seller: string; amount: number }
  available: boolean
}

export function create(host: string, now: number): Game {
  return {
    host, expires: now + rules.lifetime, phase: 'lobby', deadline: 0,
    players: [], cards: [], active: 0, turn: 0, round: 0, die: 0, landed: 0, note: '',
    properties: tiles.map(() => null), available: false,
  }
}

export class GameError extends Error {}
export function check(ok: unknown, message = 'That action is no longer available.'): asserts ok {
  if (!ok) throw new GameError(message)
}

function submit(g: Game, p: Player, draft: string[]) {
  check(Array.isArray(draft) && draft.length <= prompts.length, 'Add up to three stories.')
  const cards: Story[] = []
  draft.forEach((text, slot) => {
    check(typeof text === 'string' && text.length <= rules.cardLength, 'Check the length of your story.')
    if (text.trim()) cards.push({ id: crypto.randomUUID(), author: p.id, deck: prompts[slot][0], slot, text: text.trim() })
  })
  g.cards = [...g.cards.filter(c => c.author !== p.id), ...cards]
  p.choosingStories = false
}

function nextTurn(g: Game) {
  g.deadline = 0
  if (g.players.filter(p => !p.out).length === 1) {
    g.phase = 'done'
    return
  }
  do {
    g.active = (g.active + 1) % g.players.length
    if (g.active === 0) {
      if (g.round === rules.rounds) {
        g.phase = 'done'
        return
      }
      g.round++
    }
  } while (g.players[g.active].out)
  g.turn++
  g.die = 0
  g.landed = g.players[g.active].position
  g.available = false
  g.note = ''
  g.story = undefined
  g.phase = 'roll'
}

function holdings(g: Game, p: Pick<Player, 'id'>) {
  return g.properties.flatMap((deed, i) => deed?.owner === p.id ? [{ i, cost: value(i, deed.level) }] : [])
}

function charge(g: Game, p: Player, amount: number, owner?: Player) {
  // Sell the least expensive holdings first, only when cash runs short.
  for (const { i, cost } of holdings(g, p).sort((a, b) => a.cost - b.cost)) {
    if (p.cash >= amount) break
    p.cash += cost / 2
    g.properties[i] = null
    g.note += `${p.name} sold ${tiles[i][0]} for $${cost / 2}. `
  }
  const paid = Math.min(amount, p.cash)
  p.cash -= paid
  if (owner) owner.cash += paid
  g.note += owner ? `${p.name} paid ${owner.name} $${paid} in rent.` : `${p.name} paid a $${paid} Waymo fare.`
  if (paid < amount) {
    p.out = true
    g.note += ` ${p.name} is bankrupt.`
  }
}

export function tick(g: Game, now: number) {
  if (!g.deadline || now < g.deadline) return
  if (g.phase === 'land') return nextTurn(g)
  if (g.phase !== 'move') return
  g.phase = 'land'
  g.deadline = 0
  const p = g.players[g.active]
  if (g.landed < p.position) {
    p.cash += rules.lap
    g.note = `${p.name} collected $${rules.lap} at Demo Day. `
  }
  p.position = g.landed
  const [name, kind] = tiles[g.landed]
  const deed = g.properties[g.landed]
  if (kind === 'waymo') charge(g, p, rules.fare)
  else if (deed?.owner === p.id) g.note += `${p.name} owns ${name}.`
  else if (deed) charge(g, p, rent(g.landed, deed.level), g.players.find(q => q.id === deed.owner)!)
  else if (prices[g.landed]) g.available = true
  if (p.out) g.deadline = now + rules.resultMs
  if (g.cards.length && !p.out) {
    const matching = g.cards.filter(c => c.deck === kind)
    const pool = matching.length ? matching : g.cards
    const story = pool[Math.floor(Math.random() * pool.length)]
    g.cards.splice(g.cards.indexOf(story), 1)
    if (g.players.length >= 3) {
      g.bonusStories ??= []
      g.bonusStories.push(story)
    } else g.story = story
  }
}

// Each player works through their own queue independently of the turn clock.
function bonusFor(g: Game, p: Player) {
  if (p.out || g.players.length < 3 || g.phase === 'done' || g.phase === 'lobby') return
  const stories = g.bonusStories?.filter(story => story.author !== p.id)
  const { index = 0, guess } = g.progress?.[p.id] ?? {}
  const story = stories?.[index]
  if (!story) return
  return { story, index, guess, more: index + 1 < stories.length }
}

function lobby(g: Game, key: string, action: Action) {
  const me = g.players.find(p => p.key === key)
  if (action.type === 'join') {
    check(!me, 'You already joined.')
    const reserved = key !== g.host && !g.players.some(p => p.key === g.host) ? 1 : 0
    check(g.players.length < rules.maxPlayers - reserved, 'This room is full.')
    const { name, token } = action
    check(typeof name === 'string' && name.trim() && name.length <= rules.nameLength, 'Pick a short name.')
    check(!g.players.some(p => p.name.toLowerCase() === name.trim().toLowerCase()), 'That name is taken.')
    check(tokens.includes(token) && !g.players.some(p => p.token === token), 'Pick another token.')
    g.players.push({ key, id: crypto.randomUUID(), name: name.trim(), token,
      position: 0, cash: rules.cash, out: false, choosingStories: true })
    return
  }
  check(me, 'Join the room first.')
  if (action.type === 'submit') return submit(g, me, action.cards)
  check(key === g.host, 'Only the host can do that.')
  switch (action.type) {
    case 'remove':
      check(action.id !== me.id)
      g.players = g.players.filter(p => p.id !== action.id)
      g.cards = g.cards.filter(c => c.author !== action.id)
      return
    case 'delete':
      g.cards = g.cards.filter(c => c.id !== action.id)
      return
    case 'start':
      check(g.players.length >= rules.minPlayers, 'Invite another player first.')
      check(g.players.every(p => !p.choosingStories), 'Wait for everyone to save or skip stories.')
      for (let i = g.players.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[g.players[i], g.players[j]] = [g.players[j], g.players[i]]
      }
      g.active = -1
      return nextTurn(g)
    default: throw new GameError('Start the game first.')
  }
}

export function act(g: Game, key: string, action: Action, now: number) {
  check(now < g.expires, 'This room expired.')
  if (g.phase === 'lobby') return lobby(g, key, action)
  const me = g.players.find(p => p.key === key)
  if (action.type === 'guessStory' || action.type === 'dismissStory') {
    check(me)
    const bonus = bonusFor(g, me)
    check(bonus && bonus.story.id === action.storyId)
    const progress = (g.progress ??= {})
    if (action.type === 'dismissStory') {
      progress[me.id] = { index: bonus.index + 1 }
    } else {
      check(!bonus.guess && action.author !== me.id && g.players.some(p => p.id === action.author))
      progress[me.id] = { index: bonus.index, guess: action.author }
      if (action.author === bonus.story.author) me.cash += rules.storyBonus
    }
    return
  }
  const active = g.players[g.active]
  check(me && !me.out && (g.phase === 'roll' || g.phase === 'land') && !active.out)
  check('turn' in action && action.turn === g.turn)
  if (g.offer) {
    const { tile, seller, amount, id } = g.offer
    check('id' in action && action.id === id)
    if (action.type === 'cancel') check(me === active)
    else {
      check(me.id === seller && (action.type === 'accept' || action.type === 'decline'))
      if (action.type === 'accept') {
        const deed = g.properties[tile]
        check(deed?.owner === me.id && active.cash >= amount)
        active.cash -= amount
        me.cash += amount
        deed.owner = active.id
        g.note = `${active.name} bought ${tiles[tile][0]} from ${me.name} for $${amount}.`
      } else g.note = `${me.name} declined the offer.`
    }
    g.offer = undefined
    return
  }
  check(me === active, 'Wait for your turn.')
  switch (action.type) {
    case 'roll':
      check(g.phase === 'roll')
      g.note = ''
      g.die = Math.floor(Math.random() * rules.die) + 1
      g.landed = (me.position + g.die) % tiles.length
      g.phase = 'move'
      g.deadline = now + rules.dieMs + rules.stepMs * g.die
      return
    case 'end':
      check(g.phase === 'land')
      return nextTurn(g)
    case 'buy': {
      const i = g.landed
      check(g.phase === 'land' && g.available && prices[i] && !g.properties[i] && me.cash >= prices[i])
      me.cash -= prices[i]
      g.properties[i] = { owner: me.id, level: 0 }
      g.available = false
      g.note = `${me.name} bought ${tiles[i][0]} for $${prices[i]}.`
      return
    }
    case 'sell': case 'upgrade': case 'offer': {
      const i = action.tile
      check(Number.isInteger(i))
      const deed = g.properties[i]
      check(deed)
      if (action.type === 'offer') {
        const amount = action.amount
        check(deed.owner !== me.id && Number.isInteger(amount) && amount > 0 && amount <= me.cash)
        g.offer = { id: crypto.randomUUID(), tile: i, amount, seller: deed.owner }
        return
      }
      check(deed.owner === me.id)
      if (action.type === 'sell') {
        const credit = value(i, deed.level) / 2
        me.cash += credit
        g.properties[i] = null
        g.note = `${me.name} sold ${tiles[i][0]} for $${credit}.`
      } else {
        check(deed.level < rules.maxLevel && me.cash >= rules.upgrade)
        me.cash -= rules.upgrade
        deed.level++
        g.note = `${me.name} upgraded ${tiles[i][0]}. Rent is now $${rent(i, deed.level)}.`
      }
      return
    }
    default: throw new GameError('That action is no longer available.')
  }
}

export function view(g: Game, key: string, now: number) {
  const me = g.players.find(p => p.key === key)
  const lobby = g.phase === 'lobby'
  const host = key === g.host
  check(me || lobby, 'This game has already started. Rejoin on your original device.')
  const bonus = me && bonusFor(g, me)
  return {
    now, me: me?.id, host, phase: g.phase, deadline: g.deadline,
    players: g.players.map(({ key, ...p }) => {
      const owned = holdings(g, p)
      return { ...p, host: key === g.host, owned: owned.length, worth: p.cash + owned.reduce((sum, a) => sum + a.cost, 0) }
    }),
    mine: lobby && me ? g.cards.filter(c => c.author === me.id).map(c => ({ slot: c.slot, text: c.text })) : [],
    moderation: lobby && host ? g.cards.map(({ id, deck, text }) => ({ id, deck, text }))
      .sort((a, b) => a.id.localeCompare(b.id)) : [],
    active: g.active, turn: g.turn, round: g.round, landed: g.landed, note: g.note, die: g.die,
    story: g.story && { author: g.story.author, text: g.story.text },
    bonus: bonus && {
      id: bonus.story.id, text: bonus.story.text, more: bonus.more,
      result: bonus.guess ? { correct: bonus.guess === bonus.story.author, author: bonus.story.author } : undefined,
    },
    properties: g.properties, offer: g.offer, available: g.available,
  }
}

export type View = ReturnType<typeof view>

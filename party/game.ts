import { decks, reactions, rules, tiles, tokens, type Action, type Deck, type Draft } from '../src/rules'

type Phase = 'lobby' | 'roll' | 'move' | 'guess' | 'reveal' | 'result' | 'done'
type Player = {
  key: string; id: string; name: string; token: string; points: number
  position: number; laps: number; skip: boolean; correct: number; fooled: number
}
type Moment = {
  id: string; author: string; deck: Deck; text: string
  reactions: number; shame: number
}
type Game = {
  host: string; expires: number; phase: Phase; deadline: number; started: number; ended: number
  players: Player[]; cards: Moment[]; remaining: Record<Deck, string[]>
  laps: number; active: number; turn: number; die: number; landed: number; note: string
  played: number; card?: Moment; guesses: Record<string, string>; reacts: Record<string, string>
}

export function create(host: string, now: number): Game {
  return {
    host, expires: now + rules.lifetime, phase: 'lobby', deadline: 0, started: 0, ended: 0,
    players: [], cards: [], remaining: { Magical: [], Embarrassing: [], Normal: [] },
    laps: rules.defaultLaps, active: 0, turn: 0, die: 0, landed: 0, note: '',
    played: 0, guesses: {}, reacts: {},
  }
}

export class GameError extends Error {}
export function check(ok: unknown, message = 'That action is no longer available.'): asserts ok {
  if (!ok) throw new GameError(message)
}

function ready(g: Game, p: Pick<Player, 'id'>) {
  return decks.every(deck => g.cards.some(c => c.author === p.id && c.deck === deck))
}

function submit(g: Game, p: Player, draft: Draft) {
  const cards = decks.flatMap(deck => {
    const rows = draft?.[deck]
    check(Array.isArray(rows) && rows.length > 0 && rows.length <= rules.maxCards,
      `Write 1–${rules.maxCards} moments in each category.`)
    return rows.map(text => {
      check(typeof text === 'string' && text.trim() && text.length <= rules.cardLength,
        `Keep each moment between 1 and ${rules.cardLength} characters.`)
      return { id: crypto.randomUUID(), author: p.id, deck, text: text.trim(), reactions: 0, shame: 0 }
    })
  })
  g.cards = [...g.cards.filter(c => c.author !== p.id), ...cards]
}

function phase(g: Game, name: Phase, now: number, duration: number) {
  g.phase = name
  g.deadline = duration ? now + duration : 0
}

function nextTurn(g: Game, now: number) {
  g.card = undefined
  g.guesses = {}
  g.reacts = {}
  g.note = ''
  g.die = 0
  if (g.players.every(p => p.laps >= g.laps)) {
    g.ended = now
    return phase(g, 'done', now, 0)
  }
  do {
    g.active = (g.active + 1) % g.players.length
  } while (g.players[g.active].laps >= g.laps)
  const p = g.players[g.active]
  g.turn++
  g.landed = p.position
  if (p.skip) {
    p.skip = false
    g.note = `${p.name} is still in the Waymo. Turn skipped!`
    return phase(g, 'result', now, rules.resultMs)
  }
  phase(g, 'roll', now, rules.rollMs)
}

function roll(g: Game, now: number) {
  g.die = Math.floor(Math.random() * rules.die) + 1
  g.landed = (g.players[g.active].position + g.die) % tiles.length
  phase(g, 'move', now, rules.dieMs + rules.stepMs * g.die)
}

function draw(g: Game, deck: Deck, now: number) {
  const eligible = g.cards.filter(c => c.deck === deck && c.author !== g.players[g.active].id)
  let pool = eligible.filter(c => g.remaining[deck].includes(c.id))
  // A pile containing only the roller's cards is effectively empty for this draw.
  if (!pool.length) {
    g.remaining[deck] = g.cards.filter(c => c.deck === deck).map(c => c.id)
    pool = eligible
  }
  const card = pool[Math.floor(Math.random() * pool.length)]
  g.remaining[deck] = g.remaining[deck].filter(id => id !== card.id)
  g.card = card
  g.played++
  phase(g, 'guess', now, rules.guessMs)
}

function resolveTile(g: Game, now: number) {
  const p = g.players[g.active]
  const notes: string[] = []
  function advance(to: number) {
    if (to < p.position) {
      p.laps++
      p.points += rules.go
      notes.push(`Demo Day +${rules.go}`)
    }
    p.position = to
  }
  function pay(amount: number) {
    const cost = Math.min(p.points, amount)
    p.points -= cost
    notes.push(`−${cost} points`)
  }
  advance(g.landed)
  const type = tiles[g.landed][1]
  let deck: Deck | undefined
  switch (type) {
    case 'rent': pay(rules.rent); break
    case 'tax': pay(Math.max(rules.minTax, Math.round(p.points * rules.tax))); break
    case 'coffee': p.points += rules.coffee; notes.push(`+${rules.coffee} points`); break
    case 'bill': pay(rules.bill); deck = 'Normal'; break
    case 'visit': deck = 'Embarrassing'; break
    case 'pivot':
      p.position = tiles.findIndex(t => t[1] === 'visit')
      p.skip = true
      notes.push('Back to the Waymo! Skip your next turn.')
      break
    case 'transit': {
      const stops = tiles.flatMap((t, i) => t[1] === 'transit' ? [i] : [])
      advance(stops.find(i => i > g.landed) ?? stops[0])
      notes.push(`Express to ${tiles[p.position][0]}`)
      deck = 'Normal'
      break
    }
    case 'chance': deck = decks[Math.floor(Math.random() * decks.length)]; break
    case 'go': break
    default: deck = type
  }
  g.note = notes.join(' · ')
  if (deck) draw(g, deck, now)
  else phase(g, 'result', now, rules.resultMs)
}

function reveal(g: Game, now: number) {
  const author = g.players.find(p => p.id === g.card!.author)!
  for (const p of g.players) {
    const choice = g.guesses[p.id]
    if (!choice) continue
    if (choice === author.id) {
      p.correct++
      p.points += rules.correct
    } else {
      author.fooled++
      author.points += rules.fooled
    }
  }
  phase(g, 'reveal', now, rules.revealMs)
}

export function tick(g: Game, now: number) {
  if (!g.deadline || now < g.deadline) return
  switch (g.phase) {
    case 'roll': return roll(g, now)
    case 'move': return resolveTile(g, now)
    case 'guess': return reveal(g, now)
    case 'reveal': case 'result': return nextTurn(g, now)
  }
}

export function act(g: Game, key: string, action: Action, now: number) {
  const me = g.players.find(p => p.key === key)
  const host = key === g.host
  check(!g.deadline || now < g.deadline, 'Time’s up!')
  if (action.type === 'join') {
    check(g.phase === 'lobby' && !me, 'This game has already started.')
    const reserved = !host && !g.players.some(p => p.key === g.host) ? 1 : 0
    check(g.players.length < rules.maxPlayers - reserved, 'This room is full.')
    const { name, token } = action
    check(typeof name === 'string' && name.trim() && name.length <= rules.nameLength, 'Pick a short name.')
    check(!g.players.some(p => p.name.toLowerCase() === name.trim().toLowerCase()), 'That name is taken.')
    check(tokens.includes(token) && !g.players.some(p => p.token === token), 'Pick another token.')
    g.players.push({ key, id: crypto.randomUUID(), name: name.trim(), token,
      points: rules.initial, position: 0, laps: 0, skip: false, correct: 0, fooled: 0 })
    return
  }
  check(me, 'Join the room first.')
  if (g.phase === 'lobby') {
    if (action.type === 'submit') return submit(g, me, action.cards)
    check(host, 'Only the host can do that.')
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
        check(rules.lapOptions.includes(action.laps))
        check(g.players.length >= rules.minPlayers && g.players.every(p => ready(g, p)),
          'Wait for everyone to finish their cards.')
        for (let i = g.players.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[g.players[i], g.players[j]] = [g.players[j], g.players[i]]
        }
        g.laps = action.laps
        g.started = now
        g.active = -1
        return nextTurn(g, now)
    }
  }
  check('turn' in action && g.turn === action.turn)
  switch (action.type) {
    case 'roll':
      check(g.phase === 'roll' && me === g.players[g.active], 'Not your roll.')
      return roll(g, now)
    case 'guess':
      check(g.phase === 'guess' && !g.guesses[me.id] && me.id !== g.card?.author)
      check(action.id !== me.id && g.players.some(p => p.id === action.id))
      g.guesses[me.id] = action.id
      if (Object.keys(g.guesses).length === g.players.length - 1) reveal(g, now)
      return
    case 'react': {
      check(g.phase === 'reveal' && !g.reacts[me.id] && reactions.includes(action.emoji))
      const card = g.cards.find(c => c.id === g.card!.id)!
      g.reacts[me.id] = action.emoji
      card.reactions++
      if (action.emoji === '💀' || action.emoji === '😂') card.shame++
      return
    }
    default: throw new GameError('Unknown action.')
  }
}

function highlight(g: Game, field: 'reactions' | 'shame') {
  return g.cards.filter(c => c[field] > 0 && (field !== 'shame' || c.deck === 'Embarrassing'))
    .sort((a, b) => b[field] - a[field])[0]
}

// Build a fresh allowlist for each socket. No seat keys, deck order or future cards on the wire.
export function view(g: Game, key: string, now: number) {
  const me = g.players.find(p => p.key === key)
  const lobby = g.phase === 'lobby'
  const reveal = g.phase === 'reveal'
  const done = g.phase === 'done'
  const host = key === g.host
  check(me || lobby, 'This game has already started. Rejoin on your original device.')
  return {
    now, me: me?.id, host, phase: g.phase, deadline: g.deadline, laps: g.laps,
    players: g.players.map(({ key, ...p }) => ({ ...p, host: key === g.host, ready: ready(g, p) })),
    mine: lobby && me ? g.cards.filter(c => c.author === me.id).map(c => ({ deck: c.deck, text: c.text })) : [],
    moderation: lobby && host ? g.cards.map(({ id, deck, text }) => ({ id, deck, text }))
      .sort((a, b) => a.id.localeCompare(b.id)) : [],
    active: g.active, turn: g.turn, landed: g.landed, note: g.note, die: g.die,
    card: g.card && {
      text: g.card.text, deck: g.card.deck, yours: g.card.author === me?.id,
      author: reveal ? g.card.author : undefined,
    },
    guess: me && g.guesses[me.id], count: Object.keys(g.guesses).length,
    guesses: reveal ? g.guesses : undefined, reacts: g.reacts,
    recap: done ? { played: g.played, duration: g.ended - g.started,
      most: highlight(g, 'reactions'), shame: highlight(g, 'shame') } : undefined,
  }
}

export type View = ReturnType<typeof view>

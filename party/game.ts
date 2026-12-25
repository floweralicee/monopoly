import { describe, prompts, rules, tiles, tokens, type Action, type Deck } from '../src/rules.js'

type Phase = 'lobby' | 'roll' | 'move' | 'guess' | 'reveal' | 'result' | 'done'
type Player = {
  key: string; id: string; name: string; token: string
  position: number; laps: number; skip: boolean
}
type Moment = { id: string; author: string; deck: Deck; slot: number; text: string }
type Game = {
  host: string; expires: number; phase: Phase; deadline: number
  players: Player[]; cards: Moment[]
  active: number; turn: number; die: number; landed: number; note: string
  card?: Moment; guesses: Record<string, string>
}

export function create(host: string, now: number): Game {
  return {
    host, expires: now + rules.lifetime, phase: 'lobby', deadline: 0,
    players: [], cards: [], active: 0, turn: 0, die: 0, landed: 0, note: '', guesses: {},
  }
}

export class GameError extends Error {}
export function check(ok: unknown, message = 'That action is no longer available.'): asserts ok {
  if (!ok) throw new GameError(message)
}

function ready(g: Game, p: Pick<Player, 'id'>) {
  const cards = g.cards.filter(c => c.author === p.id)
  return cards.length === prompts.length && cards.every(c => prompts[c.slot]?.[0] === c.deck)
}

// Older lobbies saved the remaining red prompt in slot 4. Don't put the
// retired gold prompt in its place or change a deck already in play.
function draftSlot(c: Moment) {
  if (c.slot === 4 && c.deck === 'red') return 2
  return prompts[c.slot]?.[0] === c.deck ? c.slot : null
}

function submit(g: Game, p: Player, draft: string[]) {
  check(Array.isArray(draft) && draft.length === prompts.length, 'Write all three cards.')
  const cards = prompts.map(([deck], slot) => {
    const text = draft[slot]
    check(typeof text === 'string' && text.trim() && text.length <= rules.cardLength,
      `Keep each moment between 1 and ${rules.cardLength} characters.`)
    return { id: crypto.randomUUID(), author: p.id, deck, slot, text: text.trim() }
  })
  g.cards = [...g.cards.filter(c => c.author !== p.id), ...cards]
}

function result(g: Game, now: number, note: string) {
  g.phase = 'result'
  g.deadline = now + rules.resultMs
  g.note = note
}

function nextTurn(g: Game, now: number) {
  g.card = undefined
  g.guesses = {}
  g.note = ''
  g.die = 0
  g.deadline = 0
  if (!g.cards.length) {
    g.phase = 'done'
    return
  }
  g.active = (g.active + 1) % g.players.length
  const p = g.players[g.active]
  g.turn++
  g.landed = p.position
  if (p.skip) {
    p.skip = false
    return result(g, now, `${p.name} is still in the Waymo. Turn skipped!`)
  }
  g.phase = 'roll'
}

function roll(g: Game, now: number) {
  g.die = Math.floor(Math.random() * rules.die) + 1
  g.landed = (g.players[g.active].position + g.die) % tiles.length
  g.phase = 'move'
  g.deadline = now + rules.dieMs + rules.stepMs * g.die
}

function resolveTile(g: Game, now: number) {
  const p = g.players[g.active]
  if (g.landed < p.position) p.laps++
  p.position = g.landed
  const kind = tiles[p.position][1]
  if (kind === 'waymo') p.skip = true
  if (kind === 'waymo' || kind === 'go') return result(g, now, describe(kind))

  // The roller's cards stay in the pile for someone else's turn.
  const eligible = g.cards.filter(c => c.author !== p.id)
  if (!eligible.length) return result(g, now, 'Only the roller’s cards are left. Passing the die!')
  const matching = eligible.filter(c => c.deck === kind)
  const pool = matching.length ? matching : eligible
  g.card = pool[Math.floor(Math.random() * pool.length)]
  g.cards.splice(g.cards.indexOf(g.card), 1)
  g.phase = 'guess'
  g.deadline = 0
}

export function tick(g: Game, now: number) {
  if (!g.deadline || now < g.deadline) return
  if (g.phase === 'move') resolveTile(g, now)
  else if (g.phase === 'result') nextTurn(g, now)
}

export function act(g: Game, key: string, action: Action, now: number) {
  const me = g.players.find(p => p.key === key)
  const host = key === g.host
  check(now < g.expires, 'This room expired.')
  if (action.type === 'join') {
    check(g.phase === 'lobby' && !me, 'This game has already started.')
    const reserved = !host && !g.players.some(p => p.key === g.host) ? 1 : 0
    check(g.players.length < rules.maxPlayers - reserved, 'This room is full.')
    const { name, token } = action
    check(typeof name === 'string' && name.trim() && name.length <= rules.nameLength, 'Pick a short name.')
    check(!g.players.some(p => p.name.toLowerCase() === name.trim().toLowerCase()), 'That name is taken.')
    check(tokens.includes(token) && !g.players.some(p => p.token === token), 'Pick another token.')
    g.players.push({ key, id: crypto.randomUUID(), name: name.trim(), token,
      position: 0, laps: 0, skip: false })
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
        check(g.players.length >= rules.minPlayers && g.players.every(p => ready(g, p)),
          'Wait for everyone to finish their cards.')
        for (let i = g.players.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[g.players[i], g.players[j]] = [g.players[j], g.players[i]]
        }
        g.active = -1
        return nextTurn(g, now)
      default: throw new GameError('Start the game first.')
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
      return
    case 'reveal':
      check(g.phase === 'guess' && me.id === g.card?.author, 'Only the author can reveal this card.')
      check(Object.keys(g.guesses).length === g.players.length - 1, 'Wait for all guesses.')
      g.phase = 'reveal'
      return
    case 'next':
      check(g.phase === 'reveal')
      return nextTurn(g, now)
    default: throw new GameError('Unknown action.')
  }
}

// Build a fresh allowlist for each socket. No seat keys, deck order or future cards on the wire.
export function view(g: Game, key: string, now: number) {
  const me = g.players.find(p => p.key === key)
  const lobby = g.phase === 'lobby'
  const reveal = g.phase === 'reveal'
  const host = key === g.host
  check(me || lobby, 'This game has already started. Rejoin on your original device.')
  return {
    now, me: me?.id, host, phase: g.phase, deadline: g.deadline, remaining: g.cards.length,
    players: g.players.map(({ key, ...p }) => ({ ...p, host: key === g.host, ready: !lobby || ready(g, p) })),
    mine: lobby && me ? g.cards.filter(c => c.author === me.id).map(c => ({ slot: draftSlot(c), text: c.text })) : [],
    moderation: lobby && host ? g.cards.map(({ id, deck, text }) => ({ id, deck, text }))
      .sort((a, b) => a.id.localeCompare(b.id)) : [],
    active: g.active, turn: g.turn, landed: g.landed, note: g.note, die: g.die,
    card: g.card && {
      text: g.card.text, deck: g.card.deck, yours: g.card.author === me?.id,
      author: reveal ? g.card.author : undefined,
    },
    guess: me && g.guesses[me.id], count: Object.keys(g.guesses).length,
    guesses: reveal ? g.guesses : undefined,
  }
}

export type View = ReturnType<typeof view>

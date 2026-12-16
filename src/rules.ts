export const rules = {
  minPlayers: 3, maxPlayers: 8, nameLength: 18, maxCards: 3, cardLength: 140,
  lapOptions: [2, 3, 4], defaultLaps: 3, die: 6,
  initial: 500, correct: 100, fooled: 50, go: 200, coffee: 50,
  rent: 100, bill: 50, tax: 0.1, minTax: 50,
  rollMs: 15000, guessMs: 20000, revealMs: 5500, resultMs: 3000,
  stepMs: 165, dieMs: 450, lifetime: 24 * 60 * 60 * 1000,
}

export const tokens = ['🍒','🐻','🥑','👻','🌁','🌮','🐸','🦀','🛸','🦦','🥐','🛼']
export const reactions = ['😂', '😭', '🔥', '💀']
export const decks = ['Magical', 'Embarrassing', 'Normal'] as const
export type Deck = typeof decks[number]
export type Draft = Record<Deck, string[]>
export const prompts: Record<Deck, [string, string]> = {
  Magical: ['Something magical or happy that happened to you this year', 'Got the job. Called my mom from the 38R.'],
  Embarrassing: ["Something embarrassing or bad. The kind you'd only tell friends.", 'Said “you too” when the Waymo told me to enjoy my day.'],
  Normal: ['Something normal, a small everyday thing from your year', 'Ate cereal for dinner four nights in a row.'],
}

export const tiles = [
  ['Demo Day', 'go'], ['The Tenderloin', 'Embarrassing'], ['SoMa', 'Embarrassing'],
  ['Founder Chance', 'chance'], ['Rent Is Due', 'rent'], ['BART', 'transit'],
  ['Stuck in a Waymo', 'visit'], ['The Mission', 'Embarrassing'], ['Hayes Valley', 'Magical'],
  ['Office Hours', 'Normal'], ['PG&E Bill', 'bill'], ['Caltrain', 'transit'],
  ['Free Coffee', 'coffee'], ['The Marina', 'Normal'], ['Pacific Heights', 'Magical'],
  ['Founder Chance', 'chance'], ['Burn Rate', 'tax'], ['Muni', 'transit'],
  ['Pivot to the Waymo', 'pivot'], ['The Presidio', 'Magical'], ['Golden Gate Park', 'Magical'],
  ['Office Hours', 'Normal'], ['Internet Bill', 'bill'], ['Cable Car', 'transit'],
] as const
export type Tile = typeof tiles[number][1]

export function describe(type: Tile) {
  switch (type) {
    case 'go': return `+${rules.go} each time you pass or land here`
    case 'rent': return `Pay ${rules.rent} points`
    case 'coffee': return `+${rules.coffee} points`
    case 'bill': return `Pay ${rules.bill} points, then draw Normal`
    case 'tax': return `Pay ${rules.tax * 100}% (at least ${rules.minTax})`
    case 'transit': return 'Ride to the next stop, then draw Normal'
    case 'pivot': return 'Go to Stuck in a Waymo and skip a turn'
    case 'visit': return 'Just visiting! Draw Embarrassing'
    case 'chance': return 'Draw from a random deck'
    default: return `Draw ${type}`
  }
}

export type Action =
  | { type: 'join'; name: string; token: string }
  | { type: 'submit'; cards: Draft }
  | { type: 'remove' | 'delete'; id: string }
  | { type: 'start'; laps: number }
  | { type: 'roll'; turn: number }
  | { type: 'guess'; turn: number; id: string }
  | { type: 'react'; turn: number; emoji: string }

export type Hello = { type: 'hello'; key: string; create: boolean }

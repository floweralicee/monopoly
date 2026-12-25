export const rules = {
  cash: 800, rounds: 12, lap: 100, fare: 40, upgrade: 80, maxLevel: 2,
  minPlayers: 2, maxPlayers: 8, nameLength: 18, cardLength: 140, die: 6,
  stepMs: 180, dieMs: 450, resultMs: 3500, lifetime: 24 * 60 * 60 * 1000,
}

export const colors: Record<string, string> = {
  Red: '#ea3038', Blue: '#2564ec', Green: '#009854', Yellow: '#ffbe04',
  Purple: '#823cd5', Orange: '#ff6b0e', Pink: '#f13994', Teal: '#00aab9',
}
export const tokens = Object.keys(colors)
export const prompts = [
  ['gold', 'The best thing that happened to you this year', 'Got the job. Called my mom from the 38R.'],
  ['gold', 'Something that made you laugh until it hurt', 'My roommate tried to teach our cat to high-five.'],
  ['red', 'Something that went wrong that you can only laugh about now', 'Booked a flight to Portland. Wrong Portland.'],
] as const
export type Deck = typeof prompts[number][0]

export const tiles = [
  ['Demo Day', 'go'], ['Hayes Valley', 'gold'], ['The Tenderloin', 'red'],
  ['North Beach', 'gold'], ['SoMa', 'red'], ['Stuck in a Waymo', 'waymo'],
  ['Pacific Heights', 'gold'], ['The Mission', 'red'], ['The Castro', 'gold'],
  ['Haight-Ashbury', 'gold'], ['Noe Valley', 'gold'], ['Dogpatch', 'red'],
  ['Chinatown', 'gold'], ['The Marina', 'red'], ['Nob Hill', 'gold'],
  ['The Presidio', 'gold'], ['The Sunset', 'red'], ['Golden Gate Park', 'gold'],
  ['Bernal Heights', 'gold'], ['The Richmond', 'red'],
] as const

// Order matches the route around the square. Zero marks a public space.
export const prices = [0, 160, 100, 180, 140, 0, 220, 160, 180, 160, 200, 120, 140, 200, 220, 180, 100, 200, 140, 120]
export type Property = { owner: string; level: number }
export function rent(i: number, level: number) {
  return Math.round(prices[i] / 20) * 6 + level * 40
}
export function value(i: number, level: number) {
  return prices[i] + level * rules.upgrade
}
export function describe(i: number, level = 0) {
  if (i === 0) return `Collect $${rules.lap} each time you pass.`
  if (tiles[i][1] === 'waymo') return `Pay a $${rules.fare} ride fare.`
  return `$${value(i, level)} · Rent $${rent(i, level)}`
}

export type Action =
  | { type: 'join'; name: string; token: string }
  | { type: 'submit'; cards: string[] }
  | { type: 'remove' | 'delete'; id: string }
  | { type: 'start' }
  | { type: 'roll' | 'buy' | 'end'; turn: number }
  | { type: 'upgrade' | 'sell'; turn: number; tile: number }
  | { type: 'offer'; turn: number; tile: number; amount: number }
  | { type: 'accept' | 'decline' | 'cancel'; turn: number; id: string }

export type Hello = { type: 'hello'; key: string; create: boolean }

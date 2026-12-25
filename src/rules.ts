export const rules = {
  storyBonus: 20,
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

// Monthly one-bedroom asking rents, December 2026. See README for sources.
// For the two large districts, average the inner, central and outer areas.
const sunset = [3945, 4026, 3800] as const
const richmond = [4095, 3995, 4150] as const
const mean = (values: readonly number[]) => Math.round(values.reduce((a, b) => a + b, 0) / values.length)
export const tiles = [
  ['Demo Day', 'go', 0],
  ['Hayes Valley', 'gold', 4412],
  ['The Tenderloin', 'red', 2185],
  ['North Beach', 'gold', 4597],
  ['SoMa', 'red', 4329],
  ['Stuck in a Waymo', 'waymo', 0],
  ['Pacific Heights', 'gold', 4240],
  ['The Mission', 'red', 4095],
  ['The Castro', 'gold', 4497],
  ['Haight-Ashbury', 'gold', 4145],
  ['Noe Valley', 'gold', 4203],
  ['Dogpatch', 'red', 4793],
  ['Chinatown', 'gold', 2515],
  ['The Marina', 'red', 5250],
  ['Nob Hill', 'gold', 4195],
  ['The Presidio', 'gold', 4225],
  ['The Sunset', 'red', mean(sunset)],
  ['Golden Gate Park', 'gold', mean([sunset[0], richmond[0]])],
  ['Bernal Heights', 'gold', 3402],
  ['The Richmond', 'red', mean(richmond)],
] as const

// Preserve the original ~30% rent-to-price ratio. Round prices to even
// dollars so selling a property to the bank for half never creates cents.
export const rentScale = 80
export const prices = tiles.map(([, , monthly]) => 2 * Math.round(monthly / rentScale / .30 / 2))
export type Property = { owner: string; level: number }
export function rent(i: number, level: number) {
  const base = Math.round(tiles[i][2] / rentScale)
  return base + level * Math.round(base * .75)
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
  | { type: 'guessStory'; storyId: string; author: string }
  | { type: 'dismissStory'; storyId: string }
  | { type: 'roll' | 'buy' | 'end'; turn: number }
  | { type: 'upgrade' | 'sell'; turn: number; tile: number }
  | { type: 'offer'; turn: number; tile: number; amount: number }
  | { type: 'accept' | 'decline' | 'cancel'; turn: number; id: string }

export type Hello = { type: 'hello'; key: string; create: boolean }

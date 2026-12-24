export const rules = {
  minPlayers: 3, maxPlayers: 8, nameLength: 18, cardLength: 140, die: 6,
  stepMs: 180, dieMs: 450, resultMs: 3200, lifetime: 24 * 60 * 60 * 1000,
}

export const tokens = ['🍒','🐻','🥑','👻','🌁','🌮','🐸','🦀','🛸','🦦','🥐','🛼']
export const prompts = [
  ['gold', 'The best thing that happened to you this year', 'Got the job. Called my mom from the 38R.'],
  ['gold', 'Something that made you laugh until it hurt', 'My roommate tried to teach our cat to high-five.'],
  ['gold', "Something you did this year that you're quietly proud of", 'Biked all the way up my hill without walking.'],
  ['red', 'Your most embarrassing moment of the year', "Waved back at someone who wasn't waving at me."],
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

export function describe(type: typeof tiles[number][1]) {
  switch (type) {
    case 'go': return 'A new lap begins. No card here.'
    case 'waymo': return 'Your car won’t let you out. Skip your next turn.'
    default: return `Draw a ${type} card.`
  }
}

export type Action =
  | { type: 'join'; name: string; token: string }
  | { type: 'submit'; cards: string[] }
  | { type: 'remove' | 'delete'; id: string }
  | { type: 'start' }
  | { type: 'roll' | 'reveal' | 'next'; turn: number }
  | { type: 'guess'; turn: number; id: string }

export type Hello = { type: 'hello'; key: string; create: boolean }

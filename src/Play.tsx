import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Building2, CarTaxiFront, Church, Dog, Flower2, House, MapPin, Mountain,
  Music, Pizza, Rainbow, RotateCcw, Sailboat, Store, Sun, Theater, Trees, TentTree, Waves, X,
} from 'lucide-react'
import type { mountBoard } from './board3d'
import { describe, rules, tiles } from './rules'
import type { Props } from './room'

type State = Props['state']
const landmarks = new Map([
  ['Demo Day', ArrowLeft], ['Hayes Valley', Music], ['The Tenderloin', Theater],
  ['North Beach', Pizza], ['SoMa', Building2], ['Stuck in a Waymo', CarTaxiFront],
  ['Pacific Heights', House], ['The Mission', Church], ['The Castro', Rainbow],
  ['Haight-Ashbury', Flower2], ['Dogpatch', Dog], ['Chinatown', Store],
  ['The Marina', Sailboat], ['The Presidio', TentTree], ['The Sunset', Sun],
  ['Golden Gate Park', Trees], ['Bernal Heights', Mountain], ['The Richmond', Waves],
])

function Die({ value }: { value: number }) {
  if (!value) return <img src="/die.svg" alt=""/>
  const faces = ['', '4', '08', '048', '0268', '02468', '023568']
  return <svg viewBox="0 0 82 86">
    <rect x="3" y="7" width="76" height="76" rx="15" fill="currentColor"/>
    <rect x="3" y="3" width="76" height="76" rx="15" stroke="currentColor" strokeWidth="4" fill="#ff604c"/>
    {[...faces[value]].map(n => <circle key={n} cx={21 + Number(n) % 3 * 20}
      cy={21 + Math.floor(Number(n) / 3) * 20} r="6.3" fill="#fff9e8"/>)}
  </svg>
}
function cell(i: number) {
  if (i <= 5) return [5 - i, 5]
  if (i <= 10) return [0, 10 - i]
  if (i <= 15) return [i - 10, 0]
  return [5, i - 15]
}

function Board({ state: s }: { state: State }) {
  const [peek, setPeek] = useState<number>()
  const [steps, setSteps] = useState(0)
  const active = s.players[s.active]
  useEffect(() => {
    setSteps(0)
    if (s.phase !== 'move') return
    const timers = Array.from({ length: s.die }, (_, i) =>
      setTimeout(() => setSteps(i + 1), s.deadline - s.now - rules.stepMs * (s.die - i)))
    return () => timers.forEach(clearTimeout)
  }, [s.phase, s.deadline, s.die, s.now])
  useEffect(() => { setPeek(undefined) }, [s.turn])
  const positions = s.players.map((p, i) =>
    (p.position + (s.phase === 'move' && i === s.active ? steps : 0)) % tiles.length)

  const board = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof mountBoard> | null>(null)
  const [interactive, setInteractive] = useState(false)
  useEffect(() => {
    let cancelled = false
    import('./board3d').then(({ mountBoard }) => {
      if (cancelled || !board.current) return
      scene.current = mountBoard(board.current)
      setInteractive(true)
    }).catch(() => { /* The HTML board remains playable without WebGL. */ })
    return () => {
      cancelled = true
      scene.current?.dispose()
    }
  }, [])

  return <section className="table" aria-label="SF game board">
    <div className="board-heading">
      <div>
        <span>Turn {s.turn} · {s.remaining ? `${s.remaining} ${s.remaining === 1 ? 'card' : 'cards'} left` : 'Last card'}</span>
        <h2>{active.token} {active.id === s.me ? 'Your turn' : `${active.name}’s turn`}</h2>
      </div>
      {interactive && <button className="icon" aria-label="Reset board view" title="Reset board view"
        onClick={() => { scene.current?.reset(); setPeek(undefined) }}><RotateCcw/></button>}
    </div>
    <div className="board-wrap">
      <div className="board" ref={board}>
        <canvas role="img" aria-label="Union Square Christmas tree and skaters on the ice rink"/>
        <div className="flat-square" aria-hidden="true">🎄<small>Union Square</small></div>
        {tiles.map(([name, kind], i) => {
          const [x, y] = cell(i)
          const Icon = landmarks.get(name) ?? House
          const group = s.players.filter((_, j) => positions[j] === i)
          return <button key={i} aria-label={`${name}: ${describe(kind)}`}
            style={{ gridColumnStart: x + 1, gridRowStart: y + 1 }}
            className={`tile ${kind} ${group.length ? 'occupied' : ''}`}
            onClick={() => setPeek(i === peek ? undefined : i)}>
            {group.length ? <span className="pieces" style={{ gridTemplateColumns: `repeat(${Math.min(4, group.length)}, 1fr)` }}>
              {group.map(p => <span key={p.id} title={p.name} aria-label={`${p.name}: ${name}`}
                className={`pawn ${p === active ? 'moving' : ''}`}>{p.token}</span>)}
            </span> : <Icon/>}
            <span className="place">{name}</span>
          </button>
        })}
      </div>
      {peek !== undefined && <button className="tile-info paper" onClick={() => setPeek(undefined)}>
        <X/><strong>{tiles[peek][0]}</strong>{describe(tiles[peek][1])}
      </button>}
    </div>
    {interactive && <div className="board-hint"><b>Union Square</b> · Drag to rotate · <span>Pinch</span> to zoom</div>}
  </section>
}

function Moment({ state: s, send }: Props) {
  const card = s.card!
  const author = s.players.find(p => p.id === card.author)
  const choice = s.players.find(p => p.id === s.guess)
  const right = s.players.filter(p => s.guesses?.[p.id] === card.author && author)
  const needed = s.players.length - 1
  const allIn = s.count === needed
  const progress = needed === 1 ? (allIn ? 'Guess is in' : 'Waiting for a guess…') : `${s.count} of ${needed} guesses in`
  return <>
    <section key={s.phase} className={`moment ${card.deck}`}>
      <b>{card.deck === 'gold' ? 'Good' : 'Bad'} moment</b>
      <blockquote>“{card.text}”</blockquote>
      {author && <h2>{author.token} {author.name}</h2>}
    </section>
    {author ? <>
      <h3>Tell us about it.</h3>
      <p>{right.length ? `${right.map(p => p.name).join(', ')} guessed right` : 'Nobody guessed right'}</p>
      <button className="btn primary" onClick={() => send({ type: 'next', turn: s.turn })}>Next <ArrowRight/></button>
    </> : <>
      {card.yours ? <>
        <h3>This one’s yours. Watch them guess.</h3>
        <button className="btn primary" disabled={!allIn} onClick={() => send({ type: 'reveal', turn: s.turn })}>It’s me</button>
      </> : choice ? <h3>You picked {choice.token} {choice.name}</h3> : <>
        <h3>Who wrote it?</h3>
        <div className="options">{s.players.filter(p => p.id !== s.me).map(p =>
          <button key={p.id} onClick={() => send({ type: 'guess', turn: s.turn, id: p.id })}>
            {p.token} {p.name}
          </button>)}</div>
      </>}
      <small>{allIn && !card.yours ? 'Waiting for the author to reveal…' : progress}</small>
    </>}
  </>
}

export function Play({ state: s, send }: Props) {
  const active = s.players[s.active]
  const mine = active.id === s.me
  const rolling = s.phase === 'roll'
  useEffect(() => { window.scrollTo(0, 0) }, [s.turn])
  return <main className="play">
    <Board state={s}/>
    <section className="panel stack center" aria-live="polite">
      <div className="location"><MapPin size={18}/>{tiles[s.landed][0]}{s.die > 0 && <span> · Rolled {s.die}</span>}</div>
      {s.note && <b>{s.note}</b>}
      {s.card ? <Moment state={s} send={send}/> : <>
        <div className={`die ${s.phase === 'move' ? 'spin' : ''}`} aria-hidden>
          <Die value={s.die}/>
        </div>
        {rolling ? <>
          {mine ? <button className="btn primary" onClick={() => send({ type: 'roll', turn: s.turn })}>Roll the die</button> :
            <h2>Waiting for {active.name} to roll</h2>}
        </> : <h3>{s.phase === 'move' ? `${active.name} rolled a ${s.die}` : 'Passing the die…'}</h3>}
      </>}
      <div className="turn-order">
        {s.players.map(p => <div className={p === active ? 'active' : ''} key={p.id}>
          <span>{p.token} {p.name}</span><small>{p.skip ? <CarTaxiFront aria-label="Skipping next turn"/> : `Lap ${p.laps + 1}`}</small>
        </div>)}
      </div>
    </section>
  </main>
}

export function End({ state }: { state: State }) {
  return <main className="paper narrow center stack">
    <h2>That’s the game</h2>
    <h3>{state.players.map(p => p.token).join(' ')}</h3>
    <p>Both decks are empty. Thanks for sharing your year.</p>
    <a href="/" className="btn primary">Back home</a>
  </main>
}

import { useEffect, useState } from 'react'
import {
  ArrowLeft, Building2, BusFront, CarTaxiFront, CircleHelp, Coffee, Flame, House,
  MapPin, MessageCircle, Sailboat, Store, Theater, TrainFront, Trees, TentTree, X, Zap, Wifi,
} from 'lucide-react'
import { describe, reactions, rules, tiles } from './rules'
import type { Props } from './room'

type State = Props['state']
function CableCar() {
  return <svg viewBox="0 0 32 32" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d="M3 8h26l-3-4H6Zm3 0v17h20V8M3 16h26M12 8v8m8-8v8M10 25l-4 5m16-5 4 5M4 28h24"/>
    <circle cx="16" cy="20.5" r="2.3" fill="#fff9e8"/>
  </svg>
}
const symbols = {
  go: ArrowLeft, rent: House, visit: CarTaxiFront, pivot: CarTaxiFront, transit: TrainFront,
  coffee: Coffee, tax: Flame, bill: Zap, chance: CircleHelp,
  Magical: House, Embarrassing: Building2, Normal: MessageCircle,
}
const landmarks = new Map([
  ['The Tenderloin', Theater], ['The Mission', Store], ['The Marina', Sailboat],
  ['The Presidio', TentTree], ['Golden Gate Park', Trees], ['Internet Bill', Wifi], ['Muni', BusFront],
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
  if (i <= 6) return [6 - i, 6]
  if (i <= 12) return [0, 12 - i]
  if (i <= 18) return [i - 12, 0]
  return [6, i - 18]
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

  return <section className="board" aria-label="SF game board">
    {tiles.map(([name, kind], i) => {
      const [x, y] = cell(i)
      const Icon = name === 'Cable Car' ? CableCar : landmarks.get(name) ?? symbols[kind]
      return <button key={i} aria-label={`${name}: ${describe(kind)}`}
        style={{gridColumn: x + 1, gridRow: y + 1}}
        className={`tile ${kind} ${positions[s.active] === i ? 'current' : ''}`}
        onClick={() => setPeek(i === peek ? undefined : i)}>
        <Icon/><span>{name}</span>
      </button>
    })}
    {s.players.map((p, i) => {
      const pos = positions[i]
      const [x, y] = cell(pos)
      const group = positions.flatMap((value, index) => value === pos ? [index] : [])
      const slot = group.indexOf(i)
      const cols = Math.ceil(Math.sqrt(group.length))
      const rows = Math.ceil(group.length / cols)
      const size = [0, 55, 44, 30][cols]
      const left = (x * 100 + 50 + (slot % cols - (cols - 1) / 2) * size) / 7
      const top = (y * 100 + 50 + (Math.floor(slot / cols) - (rows - 1) / 2) * size) / 7
      return <div key={p.id} title={p.name} aria-label={`${p.name}: ${tiles[pos][0]}`}
        className={`pawn ${p === active ? 'moving' : ''}`} style={{
          left: `${left}%`, top: `${top}%`, width: `${size / 7}%`,
          fontSize: `${size / 11}cqw`, transitionDuration: `${rules.stepMs - 10}ms`,
        }}>{p.token}</div>
    })}
    <div className="board-middle">
      {peek !== undefined ? <button className="tile-info" onClick={() => setPeek(undefined)}>
        <X/><h2>{tiles[peek][0]}</h2>{describe(tiles[peek][1])}
      </button> : <>
        <div className="turn-label">Turn {s.turn} · {s.laps} laps</div>
        <h2>{active.token} {active.id === s.me ? 'Your turn' : `${active.name}’s turn`}</h2>
        <div className="score-grid">
          {s.players.map(p => <div className={p === active ? 'active' : ''} key={p.id}>
            <span>{p.token} {p.name}</span><strong>{p.points}</strong>
            <small>{p.laps >= s.laps ? '🏁' : `${p.laps}/${s.laps}`}</small>
          </div>)}
        </div>
        <span className="board-hint">Points · laps</span>
      </>}
    </div>
  </section>
}

function Timer({ state }: { state: State }) {
  const [left, setLeft] = useState(state.deadline - state.now)
  useEffect(() => {
    const end = Date.now() + state.deadline - state.now
    const update = () => setLeft(Math.max(0, end - Date.now()))
    update()
    const id = setInterval(update, 200)
    return () => clearInterval(id)
  }, [state.deadline, state.now])
  return <span className="timer">{Math.ceil(left / 1000)}s</span>
}

function Moment({ state: s, send }: Props) {
  const card = s.card!
  const author = s.players.find(p => p.id === card.author)
  const choice = s.players.find(p => p.id === s.guess)
  const right = s.players.filter(p => s.guesses?.[p.id] === card.author && author)
  const fooled = s.count - right.length
  return <>
    <section key={s.phase} className={`moment ${card.deck}`}>
      <div className="row"><b>{card.deck}</b><Timer state={s}/></div>
      <blockquote>“{card.text}”</blockquote>
      {author && <h2>It was {author.token} {author.name}!</h2>}
    </section>
    {author ? <div className="stack reveal">
      <p><b>{right.length ? `${right.map(p => p.name).join(', ')} +${rules.correct}${right.length > 1 ? ' each' : ''}` : 'Nobody got it.'}</b></p>
      {fooled > 0 && <p>{author.name} fooled {fooled} · +{fooled * rules.fooled} points</p>}
      <div className="reactions">{reactions.map(emoji => {
        const count = Object.values(s.reacts).filter(r => r === emoji).length
        return <button key={emoji} disabled={!!s.reacts[s.me!]} aria-pressed={s.reacts[s.me!] === emoji}
          onClick={() => send({ type: 'react', turn: s.turn, emoji })}>{emoji}{count > 0 && <small>{count}</small>}</button>
      })}</div>
    </div> : <>
      {card.yours ? <h3>This one’s yours. Watch them guess.</h3> :
        choice ? <h3>Locked in: {choice.token} {choice.name}</h3> : <>
          <h3>Who wrote it?</h3>
          <div className="options">{s.players.filter(p => p.id !== s.me).map(p =>
            <button key={p.id} onClick={() => send({ type: 'guess', turn: s.turn, id: p.id })}>
              {p.token} {p.name}
            </button>)}</div>
        </>}
      <small>{s.count} of {s.players.length - 1} guesses in</small>
    </>}
  </>
}

export function Play({ state: s, send }: Props) {
  const active = s.players[s.active]
  const mine = active.id === s.me
  const rolling = s.phase === 'roll'
  return <main className="play">
    <Board state={s}/>
    <section className="paper panel stack center" aria-live="polite">
      <div className="location"><MapPin size={18}/>{tiles[s.landed][0]}{s.die > 0 && <span> · Rolled {s.die}</span>}</div>
      {s.note && <b>{s.note}</b>}
      {s.card ? <Moment state={s} send={send}/> : <>
        <div className={`die ${s.phase === 'move' ? 'spin' : ''}`} aria-hidden>
          <Die value={s.die}/>
        </div>
        {rolling ? <>
          {mine ? <button className="btn primary" onClick={() => send({ type: 'roll', turn: s.turn })}>Roll the die</button> :
            <h2>Waiting for {active.name} to roll</h2>}
          <p>Auto-roll in <Timer state={s}/></p>
        </> : <h3>{s.phase === 'move' ? `${active.name} rolled a ${s.die}!` : <>Next turn in <Timer state={s}/></>}</h3>}
      </>}
    </section>
  </main>
}

export function Recap({ state: s }: { state: State }) {
  const recap = s.recap!
  const ranking = [...s.players].sort((a, b) => b.points - a.points)
  function best(field: 'points' | 'correct' | 'fooled') {
    const max = Math.max(...ranking.map(p => p[field]))
    return ranking.filter(p => p[field] === max).map(p => `${p.token} ${p.name}`).join(' & ')
  }
  const seconds = Math.round(recap.duration / 1000)
  return <main className="paper recap stack">
    <div className="center">
      <div className="finish">Demo Day</div>
      <h2>{best('points')} {ranking[0].points === ranking[1].points ? 'tied for first!' : 'wins!'}</h2>
    </div>
    <p className="center">{recap.played} cards · {s.laps} laps each · {Math.floor(seconds / 60)}m {seconds % 60}s</p>
    <ol className="ranking">{ranking.map(p => <li key={p.id}>
      <span>#{ranking.findIndex(q => q.points === p.points) + 1}</span><b>{p.token} {p.name}</b><strong>{p.points} pts</strong>
    </li>)}</ol>
    {(['correct', 'fooled'] as const).map(field => <section key={field} className="award">
      <h3>{field === 'correct' ? 'Best detective' : 'Master of disguise'}</h3>
      <p>{ranking.some(p => p[field]) ? `${best(field)} · ${Math.max(...ranking.map(p => p[field]))} ${field === 'correct' ? 'correct' : 'fooled'}` :
        field === 'correct' ? 'Nobody guessed right.' : 'Nobody fell for it.'}</p>
    </section>)}
    {(['most', 'shame'] as const).map(field => {
      const card = recap[field]
      const p = ranking.find(p => p.id === card?.author)
      if (field === 'shame' && card && recap.most?.id === card.id) return null
      const both = card && card.id === recap.shame?.id && field === 'most'
      return <section key={field} className={card ? `bucket ${card.deck}` : 'award'}>
        <h3>{field === 'most' ? 'Most reacted' : 'Hall of shame'}{both && ' & Hall of shame'}</h3>
        {card ? <><blockquote>“{card.text}”</blockquote>
          <b>{p?.token} {p?.name} · {field === 'most' ? `${card.reactions} reaction${card.reactions === 1 ? '' : 's'}` : `${card.shame} × 😂 or 💀`}</b></> :
          <p>{field === 'most' ? 'No reactions this game.' : 'No laughs or skulls on embarrassing cards.'}</p>}
      </section>
    })}
    <a href="/" className="btn primary">Back home</a>
  </main>
}

import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Building2, CarTaxiFront, Church, Dog, Flower2, House, MapPin, Mountain,
  Music, Pizza, Rainbow, RotateCcw, Sailboat, Sparkles, Store, Sun, Theater, Trees, TentTree, Waves, X,
} from 'lucide-react'
import type { mountBoard } from './board3d'
import { Piece } from './Piece'
import { colors, describe, prices, rent, rules, tiles, value } from './rules'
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

function MarketRent({ tile }: { tile: number }) {
  const [name, , monthly] = tiles[tile]
  if (!monthly) return null
  return <small className="market-rent">
    {name === 'Golden Gate Park' ? 'Nearby 1BR' : 'Local 1BR'} · ${monthly.toLocaleString('en-US')}/mo · Dec 2026
  </small>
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

  useEffect(() => {
    scene.current?.place(s.players.flatMap((p, i) => p.out ? [] :
      [{ token: p.token, active: i === s.active, position: positions[i] }]))
  }, [interactive, s.players, s.active, steps, s.phase])

  return <section className="table" aria-label="SF game board">
    <div className="board-heading">
      <div>
        <span>Round {s.round} of {rules.rounds} · ${active.cash} cash</span>
        <h2><Piece token={active.token}/> {active.id === s.me ? 'Your turn' : `${active.name}’s turn`}</h2>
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
          const group = s.players.filter((p, j) => !p.out && positions[j] === i)
          const deed = s.properties[i]
          const owner = deed && s.players.find(p => p.id === deed.owner)
          return <button key={i} aria-label={`${name}: ${describe(i, deed?.level)}${owner ? ` · ${owner.name}` : ''}`}
            style={{ gridColumnStart: x + 1, gridRowStart: y + 1 }}
            className={`tile ${kind} ${group.length ? 'occupied' : ''} ${group.length > 2 ? 'crowded' : ''}`}
            onClick={() => setPeek(i === peek ? undefined : i)}>
            {group.length ? <span className="pieces" style={{ gridTemplateColumns: `repeat(${Math.min(4, group.length)}, 1fr)` }}>
              {group.map(p => <span key={p.id} title={p.name} aria-label={`${p.name}: ${name}`}
                className={`pawn ${p === active ? 'moving' : ''}`}><Piece token={p.token}/></span>)}
            </span> : owner ? <span className="owner"><House style={{ color: colors[owner.token], fill: colors[owner.token] }}/>{'★'.repeat(deed!.level)}</span> : <Icon/>}
            <span className="place">{name}</span>
          </button>
        })}
      </div>
      {peek !== undefined && <button className="tile-info paper" onClick={() => setPeek(undefined)}>
        <X/><strong>{tiles[peek][0]}</strong>
        {describe(peek, s.properties[peek]?.level)}
        <MarketRent tile={peek}/>
        {s.players.filter((p, i) => !p.out && positions[i] === peek).map(p =>
          <span key={p.id}><Piece token={p.token}/> {p.name}</span>)}
        {s.properties[peek] && <span>Owned by {s.players.find(p => p.id === s.properties[peek]?.owner)?.name}</span>}
      </button>}
    </div>
    {interactive && <div className="board-hint"><b>Union Square</b> · Drag to rotate · <span>Pinch</span> to zoom</div>}
  </section>
}

function Properties({ state: s, send }: Props) {
  const me = s.players.find(p => p.id === s.me)!
  const canManage = s.players[s.active] === me && !me.out && !s.offer && s.phase !== 'move'
  const owned = s.properties.flatMap((deed, i) => deed ? [{ i, ...deed }] : [])
  owned.sort((a, b) => Number(b.owner === me.id) - Number(a.owner === me.id))
  return <details className="portfolio">
    <summary>Properties ({me.owned}) · ${me.worth} net worth</summary>
    {!owned.length && <p>Land on a neighborhood to buy it.</p>}
    {owned.map(({ owner, level, i }) => {
      const mine = owner === me.id
      const seller = s.players.find(p => p.id === owner)!
      const price = value(i, level)
      return <article key={i}>
        <div className="row"><b>{tiles[i][0]} {'★'.repeat(level)}</b><span><Piece token={seller.token}/> {mine ? 'You' : seller.name}</span></div>
        <small>Value ${price} · Rent ${rent(i, level)}</small>
        {canManage && (mine ? <div className="deal">
          {level < rules.maxLevel && <button className="mini" disabled={me.cash < rules.upgrade}
            onClick={() => send({ type: 'upgrade', tile: i, turn: s.turn })}>Upgrade ${rules.upgrade} · +${rent(i, level + 1) - rent(i, level)} rent</button>}
          <button className="mini" onClick={() => {
            if (confirm(`Sell ${tiles[i][0]} back to the bank for $${price / 2}?`)) send({ type: 'sell', tile: i, turn: s.turn })
          }}>Sell ${price / 2}</button>
        </div> : <form className="deal" onSubmit={e => {
          e.preventDefault()
          const amount = Number(new FormData(e.currentTarget).get('price'))
          send({ type: 'offer', tile: i, amount, turn: s.turn })
          e.currentTarget.closest('details')!.open = false
          window.scrollTo(0, 0)
        }}>
          <input type="number" inputMode="numeric" required min="1" max={me.cash} name="price"
            aria-label={`Offer for ${tiles[i][0]}`} placeholder={`$${price}`}/>
          <button className="mini" disabled={!me.cash}>Make offer</button>
        </form>)}
      </article>
    })}
  </details>
}

function Turn({ state: s, send }: Props) {
  const active = s.players[s.active]
  const mine = active.id === s.me
  const { offer, landed, turn } = s
  if (offer) {
    const seller = s.players.find(p => p.id === offer.seller)!
    const id = offer.id
    return <>
      <h2>{active.name} offers ${offer.amount} for {tiles[offer.tile][0]}</h2>
      <p>{seller.name} owns it. Current rent is ${rent(offer.tile, s.properties[offer.tile]!.level)}.</p>
      {s.me === seller.id ? <div className="deal">
        <button className="btn primary" onClick={() => send({ type: 'accept', turn, id })}>Accept</button>
        <button className="btn" onClick={() => send({ type: 'decline', turn, id })}>Decline</button>
      </div> : mine && <button className="btn" onClick={() => send({ type: 'cancel', turn, id })}>Cancel offer</button>}
    </>
  }
  if (s.phase !== 'land') return <>
    <div className="location"><MapPin/>{tiles[active.position][0]}</div>
    {s.note && <p>{s.note}</p>}
    <div className={`die ${s.phase === 'move' ? 'spin' : ''}`} aria-hidden><Die value={s.die}/></div>
    {s.phase === 'move' ? <h3>{active.name} rolled a {s.die}</h3> :
      mine ? <button className="btn primary" onClick={() => send({ type: 'roll', turn })}>Roll the die</button> :
        <h2>Waiting for {active.name} to roll</h2>}
  </>
  const cost = prices[landed]
  return <>
    <section className={`deed ${tiles[landed][1]}`}>
      <small>Rolled {s.die}</small>
      <h2>{tiles[landed][0]}</h2>
      {s.note && <p>{s.note}</p>}
      {s.available && <>
        <div className="deed-prices">
          <span>Price <b>${cost}</b></span>
          <span>Rent <b>${rent(landed, 0)}</b></span>
        </div>
        <MarketRent tile={landed}/>
      </>}
    </section>
    {mine && !active.out ? <div className="deal">
      {s.available && <button className="btn primary" disabled={active.cash < cost}
        onClick={() => send({ type: 'buy', turn })}>Buy ${cost}</button>}
      <button className={`btn ${s.available ? '' : 'primary'}`} onClick={() => send({ type: 'end', turn })}>
        {s.available ? 'Pass' : 'End turn'}</button>
    </div> : !active.out && <small>Waiting for {active.name}</small>}
    {s.story && <div className="memory">
      <blockquote>“{s.story.text}”</blockquote>
      <small>— {s.players.find(p => p.id === s.story?.author)?.name}</small>
    </div>}
  </>
}

function StoryBonus({ state: s, send }: Props) {
  const bonus = s.bonus
  if (!bonus) return null
  const { id, result } = bonus
  const author = result && s.players.find(p => p.id === result.author)
  return <aside className="story-bonus" aria-label="Story bonus">
    <div className="row">
      <b><Sparkles/> Story bonus · ${rules.storyBonus}</b>
      <button className="text-btn" onClick={() => send({ type: 'dismissStory', storyId: id })}>
        {result ? (bonus.more ? 'Next story' : 'Done') : 'Skip'} <ArrowRight/>
      </button>
    </div>
    <blockquote>“{bonus.text}”</blockquote>
    {result && author ? <div className="bonus-result">
      <Piece token={author.token}/> {author.name} wrote it. <b>{result.correct ? `+$${rules.storyBonus} for you!` : 'No bonus this time.'}</b>
    </div> : <>
      <p>Who wrote it?</p>
      <div className="bonus-choices">
        {s.players.filter(p => p.id !== s.me).map(p =>
          <button className="mini" key={p.id} aria-label={p.name}
            onClick={() => send({ type: 'guessStory', storyId: id, author: p.id })}>
            <Piece token={p.token}/>{p.name}
          </button>)}
      </div>
    </>}
  </aside>
}

export function Play({ state: s, send }: Props) {
  useEffect(() => { window.scrollTo(0, 0) }, [s.turn, s.offer?.id])
  return <main className="play">
    <Board state={s}/>
    <section className="panel stack center" aria-live="polite">
      <Turn state={s} send={send}/>
      <StoryBonus state={s} send={send}/>
      <div className="turn-order">
        {s.players.map((p, i) => <div className={i === s.active ? 'active' : ''} key={p.id}>
          <span><Piece token={p.token}/> {p.id === s.me ? 'You' : p.name}</span><small>{p.out ? 'Out' : `$${p.cash}`}</small>
        </div>)}
      </div>
      <Properties state={s} send={send}/>
    </section>
  </main>
}

export function End({ state }: { state: State }) {
  const standings = [...state.players].sort((a, b) => Number(a.out) - Number(b.out) || b.worth - a.worth)
  const winners = standings.filter(p => !p.out && p.worth === standings[0].worth)
  return <main className="paper narrow center stack">
    <small>Final standings · Round {state.round}</small>
    <h2>{winners.map(p => p.name).join(' & ')} {winners.length === 1 ? 'wins!' : 'tie!'}</h2>
    {standings.map(p => <div className="row" key={p.id}>
      <b><Piece token={p.token}/> {p.name}</b><span>{p.out ? 'Bankrupt' : `$${p.worth}`}</span>
    </div>)}
    <small>Net worth includes cash, property and upgrades.</small>
    <a href="/" className="btn primary">Back home</a>
  </main>
}

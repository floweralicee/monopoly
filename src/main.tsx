import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, CircleHelp, Clock3, DoorOpen, Plus, UsersRound, X } from 'lucide-react'
import { Logo, Scenery } from './Artwork'
import { Lobby, Seat } from './Lobby'
import { Play, Recap } from './Play'
import { rules } from './rules'
import { useRoom } from './room'

function Modal({ close, children }: { close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog className="paper modal" ref={ref} onCancel={close} onClick={e => {
    if (e.target === ref.current) close()
  }}>
    <div>
      <button className="icon close" aria-label="Close" onClick={close}><X/></button>
      {children}
    </div>
  </dialog>
}

function Header({ code }: { code?: string }) {
  const [help, setHelp] = useState(false)
  return <header>
    <a className="brand" href="/" aria-label="SF Wrapped home"><img src="/die.svg" alt=""/>SF Wrapped</a>
    {code && <strong className="room-label">{code}</strong>}
    <button className="help" onClick={() => setHelp(true)}><CircleHelp size={20} strokeWidth={2.6}/>How to play</button>
    {help && <Modal close={() => setHelp(false)}>
      <h2>How to play</h2>
      <ol className="steps">
        <li><b>Bring your people.</b> Share the four-letter room code with {rules.minPlayers - 1}–{rules.maxPlayers - 1} friends.</li>
        <li><b>Write your year.</b> Add one true moment in each category: magical, embarrassing and normal. Keep names out of it!</li>
        <li><b>Roll around SF.</b> Start with {rules.initial} points. Tap any tile to see what happens there. Passing Demo Day earns {rules.go}.</li>
        <li><b>Guess who.</b> You have {rules.guessMs / 1000} seconds. A correct guess earns {rules.correct} points. The author gets {rules.fooled} for each wrong guess. React after the reveal!</li>
        <li><b>Wrap it up.</b> Everyone keeps guessing until the last player finishes. Most points wins.</li>
      </ol>
      <button className="btn primary" onClick={() => setHelp(false)}>Got it!</button>
    </Modal>}
  </header>
}

function Home({ start }: { start: () => void }) {
  const [join, setJoin] = useState(false)
  const [code, setCode] = useState('')
  return <div className="home">
    <Scenery/>
    <Header/>
    <main className="hero">
      <h1 aria-label="SF Wrapped"><Logo/></h1>
      <p>Guess who did what this year.</p>
      <div className="actions">
        <button className="btn primary" onClick={start}><Plus strokeWidth={3}/>Create game</button>
        <button className="btn" onClick={() => setJoin(true)}><DoorOpen strokeWidth={2.6}/>Join with code</button>
      </div>
      <div className="meta"><UsersRound/>{rules.minPlayers}–{rules.maxPlayers} players <i/> <Clock3/>10–15 min</div>
    </main>
    {join && <Modal close={() => setJoin(false)}>
      <h2>Join a game</h2>
      <form className="stack" method="get">
        <label htmlFor="code">Enter the four-letter room code</label>
        <input className="code" id="code" name="room" autoFocus required autoComplete="off" spellCheck={false}
          placeholder="ABCD" value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}/>
        <button className="btn primary" disabled={code.length !== 4}>Join game <ArrowRight/></button>
      </form>
    </Modal>}
  </div>
}

function Room({ invite }: { invite: string }) {
  const { state, send, code, online, error, fatal, dismiss } = useRoom(invite)
  const playing = state && !['lobby', 'done'].includes(state.phase)
  useEffect(() => { window.scrollTo(0, 0) }, [playing, state?.me])
  return <div className={`room ${playing ? 'playing' : ''}`}>
    {!playing && <Scenery/>}
    <Header code={state && code}/>
    {!state || fatal ? <main className="paper narrow stack center">
      <h2>{fatal || 'Finding your table…'}</h2>
      <a className="btn" href="/"><ArrowLeft/>Back home</a>
    </main> : <>
      {!online && <div className="toast" role="status">Reconnecting…</div>}
      {error && <button className="toast" role="alert" onClick={dismiss}>{error} <X size={18}/></button>}
      {!state.me ? <Seat state={state} code={code} send={send}/> :
        state.phase === 'lobby' ? <Lobby state={state} code={code} send={send}/> :
        state.phase === 'done' ? <Recap state={state}/> :
        <Play state={state} send={send}/>}
    </>}
  </div>
}

export function App() {
  const [invite, setInvite] = useState(() => new URLSearchParams(location.search).get('room')?.toUpperCase() || null)
  if (invite && !/^[A-Z]{4}$/.test(invite)) {
    return <main className="paper narrow stack"><h2>That code doesn’t look right.</h2><a className="btn" href="/">Back home</a></main>
  }
  return invite === null ? <Home start={() => setInvite('')}/> : <Room invite={invite}/>
}

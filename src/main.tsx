import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, CircleHelp, UsersRound, X } from 'lucide-react'
import { Logo, Scenery } from './Artwork'
import { Lobby, Seat } from './Lobby'
import { Play, End } from './Play'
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

function Header({ home, code }: { home?: boolean; code?: string }) {
  const [help, setHelp] = useState(false)
  return <header>
    {home ? <div className="meta"><UsersRound/>{rules.minPlayers}–{rules.maxPlayers} players <span>· One phone each</span></div> :
      <a className="brand" href="/" aria-label="MONOPOLY WITH FRIENDS home">
        <img src="/die.svg" alt=""/><span>MONOPOLY <span>WITH FRIENDS</span></span>
      </a>}
    {code && <strong className="room-label">{code}</strong>}
    <button className="help" onClick={() => setHelp(true)}><CircleHelp/>How to play</button>
    {help && <Modal close={() => setHelp(false)}>
      <h2>How to play</h2>
      <ol className="steps">
        <li><b>Bring your people.</b> Share the four-letter room code with {rules.minPlayers - 1}–{rules.maxPlayers - 1} friends.</li>
        <li><b>Write five true stories.</b> Three good moments and two mishaps from your year. Leave names out.</li>
        <li><b>Roll around San Francisco.</b> Gold draws a good story, red draws a bad one. Demo Day starts a new lap. Get stuck in a Waymo and you’ll miss your next turn.</li>
        <li><b>Guess who.</b> Read the card aloud. Everyone except the author makes a private guess on their phone.</li>
        <li><b>Tell the story.</b> The author taps “It’s me” once everyone has guessed. Hear the story, then tap Next. Play until both decks run out. There’s no score.</li>
      </ol>
      <button className="btn primary" onClick={() => setHelp(false)}>Got it</button>
    </Modal>}
  </header>
}

function Home({ start }: { start: () => void }) {
  const [join, setJoin] = useState(false)
  const [code, setCode] = useState('')
  return <div className="home">
    <Scenery/>
    <Header home/>
    <main className="hero">
      <h1 aria-label="MONOPOLY WITH FRIENDS"><Logo/></h1>
      <p>Five stories each. Guess who wrote them.</p>
      <div className="actions">
        <button className="btn primary" onClick={start}>Create game <ArrowRight/></button>
        <button className="btn" onClick={() => setJoin(true)}>Join with code</button>
      </div>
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
    {state?.phase === 'done' && <Scenery/>}
    <Header code={playing ? code : undefined}/>
    {!state || fatal ? <main className="paper narrow stack center">
      <h2>{fatal || 'Finding your table…'}</h2>
      <a className="btn" href="/"><ArrowLeft/>Back home</a>
    </main> : <>
      {!online && <div className="toast" role="status">Reconnecting…</div>}
      {error && <button className="toast" role="alert" onClick={dismiss}>{error} <X size={18}/></button>}
      {!state.me ? <Seat state={state} code={code} send={send}/> :
        state.phase === 'lobby' ? <Lobby state={state} code={code} send={send}/> :
        state.phase === 'done' ? <End state={state}/> :
        <Play state={state} send={send}/>}
    </>}
  </div>
}

export function App() {
  const [invite, setInvite] = useState(() => new URLSearchParams(location.search).get('room')?.toUpperCase() || null)
  if (invite && !/^[A-Z]{4}$/.test(invite)) {
    return <main className="paper narrow stack"><h2>Check your room code</h2><a className="btn" href="/">Back home</a></main>
  }
  return invite === null ? <Home start={() => setInvite('')}/> : <Room invite={invite}/>
}

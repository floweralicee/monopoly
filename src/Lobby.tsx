import { Piece } from './Piece'
import { useEffect, useState } from 'react'
import { ArrowRight, Check, Copy, Dice1, Dice2, Dice3, Pencil, Trash2, X } from 'lucide-react'
import { prompts, rules, tokens } from './rules'
import type { Props } from './room'

const faces = [Dice1, Dice2, Dice3]

type LobbyProps = Props & { code: string }

function Invite({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    const url = `${location.origin}/?room=${code}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2400)
    } catch { window.prompt('Copy this invite link', url) }
  }
  return <div className="invite">
    <div><small>Room code</small><strong>{code}</strong></div>
    <button className="mini" onClick={copy}>{copied ? <Check/> : <Copy/>}{copied ? 'Copied' : 'Copy link'}</button>
  </div>
}

export function Seat({ state, code, send }: LobbyProps) {
  const [name, setName] = useState('')
  const [pick, setPick] = useState('')
  const taken = (token: string) => state.players.some(p => p.token === token)
  const token = pick && !taken(pick) ? pick : tokens.find(t => !taken(t))!
  const full = state.players.length >= rules.maxPlayers
  return <main className="paper narrow stack">
    <Invite code={code}/>
    <h2>{full ? 'Room full' : state.host ? 'Host a game' : 'Join the game'}</h2>
    {full ? <a href="/" className="btn">Back home</a> :
      <form className="stack" onSubmit={e => { e.preventDefault(); send({ type: 'join', name, token }) }}>
        <label htmlFor="name">Your name</label>
        <input id="name" value={name} maxLength={rules.nameLength} placeholder="Name or nickname"
          autoComplete="nickname" required onChange={e => setName(e.target.value)}/>
        <span id="pick-token">Pick a color</span>
        <div className="tokens" role="group" aria-labelledby="pick-token">
          {tokens.map(t => <button type="button" key={t} aria-label={t} title={t} aria-pressed={t === token}
            disabled={taken(t)} onClick={() => setPick(t)}><Piece token={t}/></button>)}
        </div>
        <button className="btn primary" disabled={!name.trim()}>Continue <ArrowRight/></button>
      </form>}
  </main>
}

function Writer({ state, send, cancel }: Props & { cancel?: () => void }) {
  const [draft, setDraft] = useState(() =>
    prompts.map((_, i) => state.mine.find(c => c.slot === i)?.text ?? ''))
  return <form className="paper stack writer" onSubmit={e => {
    e.preventDefault()
    send({ type: 'submit', cards: draft })
  }}>
    <h2>Optional stories</h2>
    <p>Share up to three stories or skip this step. With 3+ players, friends can guess who wrote it for a cash bonus. With two, your name appears right away.</p>
    {cancel ? <button type="button" className="mini" onClick={cancel}>Cancel</button> :
      <button type="button" className="mini" onClick={() => send({ type: 'submit', cards: [] })}>
        Skip stories <ArrowRight/>
      </button>}
    {prompts.map(([deck, prompt, example], i) => {
      const Face = faces[i]
      return <section key={i} className={`bucket ${deck}`}>
        <label htmlFor={`card-${i}`}><Face aria-hidden/>{prompt}</label>
        <div className="field">
          <textarea id={`card-${i}`} maxLength={rules.cardLength} rows={2}
            value={draft[i]} placeholder={example}
            onChange={e => setDraft(draft.map((text, j) => i === j ? e.target.value : text))}/>
          <span>{draft[i].length}/{rules.cardLength}</span>
        </div>
      </section>
    })}
    <button className="btn primary"><Check/>{draft.some(x => x.trim()) ? 'Save stories' : state.mine.length ? 'Remove my stories' : 'Continue to lobby'}</button>
  </form>
}

export function Lobby({ state, code, send }: LobbyProps) {
  const [editing, setEditing] = useState(false)
  const enough = state.players.length >= rules.minPlayers
  const choosing = state.players.find(p => p.id === state.me)?.choosingStories
  const waiting = state.players.some(p => p.choosingStories)
  useEffect(() => { window.scrollTo(0, 0) }, [editing, choosing])
  if (choosing) return <main className="lobby waiting">
    <Writer state={state} send={send}/>
  </main>
  return <main className={`lobby ${editing ? '' : 'waiting'}`}>
    <section className="paper stack roster">
      <Invite code={code}/>
      <div className="row"><h2>Lobby</h2><b>{state.players.length}/{rules.maxPlayers} players</b></div>
      <ul className={state.host ? 'can-remove' : undefined}>
        {state.players.map(p => <li key={p.id}>
          <Piece token={p.token}/><b>{p.name}{p.id === state.me && ' (you)'}{p.host && <small className="host-label">Host</small>}</b>
          {p.choosingStories ? <span>Joining…</span> : <span className="ready"><Check/>Ready</span>}
          {state.host && p.id !== state.me && <button className="icon" aria-label={`Remove ${p.name}`}
            onClick={() => { if (confirm(`Remove ${p.name} and their stories?`)) send({ type: 'remove', id: p.id }) }}><X size={18}/></button>}
        </li>)}
      </ul>
      {state.host && <button className="btn primary" disabled={!enough || editing || waiting} onClick={() => send({ type: 'start' })}>Start game <ArrowRight/></button>}
      {!enough ? <p className="center">Invite one more friend to play.</p> :
        waiting ? <p className="center">Waiting for everyone to save or skip stories.</p> :
        !state.host && <p className="center">Waiting for the host to start.</p>}
      {!editing && <button className="mini" onClick={() => setEditing(true)}><Pencil/>{state.mine.length ? `Edit stories (${state.mine.length})` : 'Add stories (optional)'}</button>}
      {state.host && state.moderation.length > 0 && <details>
        <summary>Review stories ({state.moderation.length})</summary>
        {state.moderation.map(c => <div className={`review ${c.deck}`} key={c.id}>
          <p>{c.text}</p>
          <button className="icon" aria-label="Delete story" onClick={() => {
            if (confirm('Remove this story?')) send({ type: 'delete', id: c.id })
          }}><Trash2/></button>
        </div>)}
      </details>}
    </section>
    {editing && <Writer key={state.mine.map(c => c.slot).join()} state={state} send={a => { send(a); setEditing(false) }}
      cancel={() => setEditing(false)}/>}
  </main>
}

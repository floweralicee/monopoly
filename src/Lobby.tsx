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
        <span id="pick-token">Pick your token</span>
        <div className="tokens" role="group" aria-labelledby="pick-token">
          {tokens.map(t => <button type="button" key={t} aria-pressed={t === token}
            disabled={taken(t)} onClick={() => setPick(t)}>{t}</button>)}
        </div>
        <button className="btn primary" disabled={!name.trim()}>Enter lobby <ArrowRight/></button>
      </form>}
  </main>
}

function Writer({ state, send, cancel }: Props & { cancel?: () => void }) {
  const [draft, setDraft] = useState(() =>
    prompts.map((_, i) => state.mine.find(c => c.slot === i)?.text ?? ''))
  const valid = draft.every(text => text.trim())
  return <form className="paper stack writer" onSubmit={e => {
    e.preventDefault()
    send({ type: 'submit', cards: draft })
  }}>
    <h2>Your year in three cards</h2>
    <p>Two good moments, one mishap. Skip names. Share only what friends can read aloud.</p>
    {state.mine.some(c => c.slot === null) ?
      <b>Review your stories. Saving will replace your previous cards with these three.</b> :
      state.mine.length > 0 && state.mine.length < prompts.length && <b>A card was removed. Fill in the blank to get ready again.</b>}
    {prompts.map(([deck, prompt, example], i) => {
      const Face = faces[i]
      return <section key={i} className={`bucket ${deck}`}>
        <label htmlFor={`card-${i}`}><Face aria-hidden/>{prompt}</label>
        <div className="field">
          <textarea id={`card-${i}`} maxLength={rules.cardLength} rows={2} required
            value={draft[i]} placeholder={example}
            onChange={e => setDraft(draft.map((text, j) => i === j ? e.target.value : text))}/>
          <span>{draft[i].length}/{rules.cardLength}</span>
        </div>
      </section>
    })}
    <button className="btn primary" disabled={!valid}><Check/>Save my cards</button>
    {cancel && <button type="button" className="text-btn" onClick={cancel}>Cancel</button>}
  </form>
}

export function Lobby({ state, code, send }: LobbyProps) {
  const [editing, setEditing] = useState(false)
  const me = state.players.find(p => p.id === state.me)!
  const ready = state.players.filter(p => p.ready).length
  const enough = state.players.length >= rules.minPlayers
  const canStart = enough && ready === state.players.length && !editing
  const writing = !me.ready || editing
  useEffect(() => { window.scrollTo(0, 0) }, [writing])
  return <main className={`lobby ${writing ? '' : 'waiting'}`}>
    <section className="paper stack roster">
      <Invite code={code}/>
      <div className="row"><h2>Lobby</h2><b>{ready}/{state.players.length} ready</b></div>
      <ul className={state.host ? 'can-remove' : undefined}>
        {state.players.map(p => <li key={p.id}>
          <span className="avatar">{p.token}</span><b>{p.name}{p.id === me.id && ' (you)'}{p.host && <small className="host-label">Host</small>}</b>
          <span className={p.ready ? 'ready' : ''}>{p.ready ? <><Check/>Ready</> : 'Writing…'}</span>
          {state.host && p.id !== me.id && <button className="icon" aria-label={`Remove ${p.name}`}
            onClick={() => { if (confirm(`Remove ${p.name} and their cards?`)) send({ type: 'remove', id: p.id }) }}><X size={18}/></button>}
        </li>)}
      </ul>
      {me.ready && !editing && <button className="mini" onClick={() => setEditing(true)}><Pencil/>Edit my {state.mine.length} cards</button>}
      {state.host && <>
        <details>
          <summary>Review cards ({state.moderation.length})</summary>
          {state.moderation.map(c => <div className={`review ${c.deck}`} key={c.id}>
            <p><b>{c.deck}</b><br/>{c.text}</p>
            <button className="icon" aria-label="Delete card" onClick={() => {
              if (confirm('Delete this card? Its writer will need to replace it.')) send({ type: 'delete', id: c.id })
            }}><Trash2/></button>
          </div>)}
        </details>
        <button className="btn primary" disabled={!canStart} onClick={() => send({ type: 'start' })}>Start game <ArrowRight/></button>
      </>}
      {!enough ? <p className="center">{rules.minPlayers - state.players.length} more {rules.minPlayers - state.players.length === 1 ? 'friend' : 'friends'} needed to play.</p> :
        !state.host ? <p className="center">The host starts once everyone’s ready.</p> :
        !canStart && <p className="center">Everyone needs to save all three cards.</p>}
    </section>
    {writing && <Writer key={state.mine.map(c => c.slot).join()} state={state} send={a => { send(a); setEditing(false) }}
      cancel={me.ready ? () => setEditing(false) : undefined}/>}
  </main>
}

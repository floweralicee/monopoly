import { useEffect, useState } from 'react'
import { ArrowRight, Check, Copy, Pencil, Plus, Trash2, X } from 'lucide-react'
import { decks, prompts, rules, tokens, type Draft } from './rules'
import type { Props } from './room'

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
    <button className="mini" onClick={copy}>{copied ? <Check/> : <Copy/>}{copied ? 'Copied!' : 'Copy link'}</button>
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
    <h2>{full ? 'Room full' : state.host ? 'You’re hosting!' : 'Grab a seat'}</h2>
    {full ? <a href="/" className="btn">Back home</a> :
      <form className="stack" onSubmit={e => { e.preventDefault(); send({ type: 'join', name, token }) }}>
        <label htmlFor="name">Your name</label>
        <input id="name" value={name} maxLength={rules.nameLength} placeholder="What do your friends call you?"
          autoComplete="nickname" required onChange={e => setName(e.target.value)}/>
        <label>Pick your token</label>
        <div className="tokens">
          {tokens.map(t => <button type="button" key={t} aria-pressed={t === token}
            disabled={taken(t)} onClick={() => setPick(t)}>{t}</button>)}
        </div>
        <button className="btn primary" disabled={!name.trim()}>Enter lobby <ArrowRight/></button>
      </form>}
  </main>
}

function Writer({ state, send, cancel }: Props & { cancel?: () => void }) {
  function rows(deck: keyof Draft) {
    const saved = state.mine.filter(c => c.deck === deck)
    return saved.length ? saved.map(c => c.text) : ['']
  }
  const [draft, setDraft] = useState<Draft>(() => ({
    Magical: rows('Magical'), Embarrassing: rows('Embarrassing'), Normal: rows('Normal'),
  }))
  const valid = decks.every(deck => draft[deck].some(text => !!text.trim()))
  return <form className="paper stack writer" onSubmit={e => {
    e.preventDefault()
    const clean = (deck: keyof Draft) => draft[deck].map(s => s.trim()).filter(Boolean)
    send({ type: 'submit', cards: { Magical: clean('Magical'), Embarrassing: clean('Embarrassing'), Normal: clean('Normal') } })
  }}>
    <h2>Your year in cards</h2>
    <p>Write 1–{rules.maxCards} true stories per color. Leave your name out.</p>
    {decks.map(deck => {
      const items = draft[deck]
      const update = (list: string[]) => setDraft({ ...draft, [deck]: list })
      return <section key={deck} className={`bucket ${deck}`}>
        <div className="row">
          <h3>{deck}</h3>
          {items.length < rules.maxCards && <button type="button" className="text-btn"
            onClick={() => update([...items, ''])}><Plus size={17}/>Add card</button>}
        </div>
        <p>{prompts[deck][0]}</p>
        {items.map((text, i) => <div className="field" key={i}>
          <textarea maxLength={rules.cardLength} rows={2} aria-label={`${deck} moment ${i + 1}`}
            value={text} placeholder={i ? 'Another one…' : prompts[deck][1]}
            onChange={e => update(items.map((item, j) => i === j ? e.target.value : item))}/>
          <span>{text.length}/{rules.cardLength}</span>
          {items.length > 1 && <button type="button" aria-label="Remove moment" className="icon"
            onClick={() => update(items.filter((_, j) => j !== i))}><X size={17}/></button>}
        </div>)}
      </section>
    })}
    <button className="btn primary" disabled={!valid}><Check/>Save my cards</button>
    {cancel && <button type="button" className="text-btn" onClick={cancel}>Cancel</button>}
  </form>
}

export function Lobby({ state, code, send }: LobbyProps) {
  const [editing, setEditing] = useState(false)
  const [laps, setLaps] = useState(rules.defaultLaps)
  const me = state.players.find(p => p.id === state.me)!
  const ready = state.players.filter(p => p.ready).length
  const enough = state.players.length >= rules.minPlayers
  const canStart = enough && ready === state.players.length && !editing
  const writing = !me.ready || editing
  useEffect(() => { if (!writing) window.scrollTo(0, 0) }, [writing])
  return <main className={`lobby ${writing ? '' : 'waiting'}`}>
    <section className="paper stack roster">
      <Invite code={code}/>
      <div className="row"><h2>Lobby</h2><b>{ready}/{state.players.length} ready</b></div>
      <ul>
        {state.players.map(p => <li key={p.id}>
          <span className="avatar">{p.token}</span><b>{p.name}{p.id === me.id && ' (you)'}{p.host && <small className="host-label">Host</small>}</b>
          <span className={p.ready ? 'ready' : ''}>{p.ready ? '✓ Ready' : 'Writing…'}</span>
          {state.host && p.id !== me.id && <button className="icon" aria-label={`Remove ${p.name}`}
            onClick={() => { if (confirm(`Remove ${p.name} and their cards?`)) send({ type: 'remove', id: p.id }) }}><X size={18}/></button>}
        </li>)}
      </ul>
      {me.ready && !editing && <button className="mini" onClick={() => setEditing(true)}><Pencil/>Edit my {state.mine.length} cards</button>}
      {!me.ready && state.mine.length > 0 && <b>A card was removed. Fill in the missing color.</b>}
      {state.host && <>
        <details>
          <summary>Review cards ({state.moderation.length})</summary>
          {state.moderation.map(c => <div className={`review ${c.deck}`} key={c.id}>
            <p><b>{c.deck}</b><br/>{c.text}</p>
            <button className="icon" aria-label="Delete card" onClick={() => {
              if (confirm('Delete this card? Its writer may need to add another.')) send({ type: 'delete', id: c.id })
            }}><Trash2 size={19}/></button>
          </div>)}
        </details>
        <div className="row"><label>Laps</label>
          <div className="laps">{rules.lapOptions.map(n =>
            <button key={n} aria-pressed={laps === n} onClick={() => setLaps(n)}>{n}</button>)}</div>
        </div>
        <button className="btn primary" disabled={!canStart} onClick={() => send({ type: 'start', laps })}>Start game <ArrowRight/></button>
      </>}
      {!enough ? <p className="center">{rules.minPlayers - state.players.length} more {rules.minPlayers - state.players.length === 1 ? 'friend' : 'friends'} needed to play.</p> :
        !state.host ? <p className="center">The host starts once everyone’s ready.</p> :
        !canStart && <p className="center">Everyone needs one card of each color.</p>}
    </section>
    {writing && <Writer state={state} send={a => { send(a); setEditing(false) }}
      cancel={me.ready ? () => setEditing(false) : undefined}/>}
  </main>
}

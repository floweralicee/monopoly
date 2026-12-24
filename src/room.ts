import { useEffect, useRef, useState } from 'react'
import ReconnectingWebSocket from 'partysocket/ws'
import type { View } from '../party/game'
import type { Action, Hello } from './rules'

export type Props = { state: View; send: (action: Action) => void }
type Reply = { state: View } | { error: string; fatal: boolean } | { collision: true }

function randomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  return Array.from(crypto.getRandomValues(new Uint8Array(4)), n => alphabet[n % alphabet.length]).join('')
}

function seatKey(room: string) {
  const name = `series-m:${room}`
  let key = localStorage.getItem(name)
  if (!key) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(name, key)
  }
  return key
}

export function useRoom(invite: string) {
  const [code, setCode] = useState(() => invite || randomCode())
  const [state, setState] = useState<View>()
  const [error, setError] = useState('')
  const [fatal, setFatal] = useState('')
  const [online, setOnline] = useState(false)
  const socket = useRef<ReconnectingWebSocket | null>(null)

  useEffect(() => {
    let key: string
    try { key = seatKey(code) }
    catch {
      setFatal('Enable site storage so we can save your seat.')
      return
    }
    let create = !invite
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
    const path = import.meta.env?.PROD ? `/api/ws?room=${code}` : `/parties/main/${code}`
    const ws = new ReconnectingWebSocket(`${protocol}://${location.host}${path}`)
    socket.current = ws
    ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', key, create } satisfies Hello))
    ws.onclose = () => setOnline(false)
    ws.onmessage = event => {
      const reply: Reply = JSON.parse(event.data)
      if ('collision' in reply) return setCode(randomCode())
      if ('error' in reply) {
        if (reply.fatal) {
          setFatal(reply.error)
          ws.close()
        } else setError(reply.error)
        return
      }
      if (create) {
        create = false
        history.replaceState(null, '', `?room=${code}`)
      }
      setOnline(true)
      setState(reply.state)
    }
    const resume = () => {
      if (document.visibilityState === 'visible') ws.reconnect()
    }
    document.addEventListener('visibilitychange', resume)
    return () => {
      document.removeEventListener('visibilitychange', resume)
      ws.close()
    }
  }, [code, invite])

  function send(action: Action) {
    setError('')
    if (!online || socket.current?.readyState !== WebSocket.OPEN) {
      setError('Reconnecting. Please try again in a moment.')
      return
    }
    socket.current.send(JSON.stringify(action))
  }
  return { state, send, code, online, error, fatal, dismiss: () => setError('') }
}

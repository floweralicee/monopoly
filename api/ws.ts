import { createServer } from 'node:http'
import { WebSocketServer, WebSocket } from 'ws'
import { BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { act, check, create, GameError, tick, view } from '../party/game.js'
import type { Action, Hello } from '../src/rules.js'

type Game = ReturnType<typeof create>
type Message = Hello | Action
const rooms = new Map<string, Room>()

function fail(ws: WebSocket, error: string, fatal: boolean) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ error, fatal }))
}

// One watcher per active room on this instance. Other instances share only the
// private persisted game. Each socket gets its own filtered view.
class Room {
  seats = new Map<WebSocket, string>()
  private queue = Promise.resolve()
  private timer?: NodeJS.Timeout
  private version?: string
  private deadline = 0
  constructor(readonly code: string) {}

  enqueue(ws?: WebSocket, message?: Message) {
    this.queue = this.queue.then(async () => {
      clearTimeout(this.timer)
      try {
        await this.update(ws, message)
      } catch (err) {
        if (err instanceof GameError && ws) fail(ws, err.message, !this.seats.has(ws))
        else {
          console.error('Room update failed', err instanceof Error ? err.name : 'unknown')
          if (ws) fail(ws, 'Could not sync the room. Please try again.', !this.seats.has(ws))
        }
      } finally {
        if (this.seats.size) {
          const wait = this.deadline ? Math.max(20, Math.min(1100, this.deadline - Date.now())) : 1100
          this.timer = setTimeout(() => this.enqueue(), wait)
        } else if (rooms.get(this.code) === this) rooms.delete(this.code)
      }
    })
  }

  private async update(ws?: WebSocket, action?: Message) {
    const path = `properties-v1/${this.code}.json`
    for (let attempt = 0; attempt < 12; attempt++) {
      const due = this.deadline && this.deadline <= Date.now()
      const data = await get(path, {
        access: 'private', useCache: false,
        // Compare the original object's ETag, not a compressed representation.
        headers: { 'Accept-Encoding': 'identity' },
        ifNoneMatch: !ws && !due ? this.version : undefined,
      })
      if (data?.statusCode === 304) return
      const now = Date.now()
      let game: Game | undefined = data ? await new Response(data.stream).json() : undefined
      let etag = data?.blob.etag
      let changed = false
      if (!game || now >= game.expires) {
        for (const client of this.seats.keys()) fail(client, 'Room expired. Start a new game.', true)
        this.seats.clear()
        if (!ws) return
        check(action?.type === 'hello' && action.create === true, 'Room not found. Check the code or ask for a new link.')
        game = create(action.key, now)
        changed = true
      }

      if (game.deadline && now >= game.deadline) {
        tick(game, now)
        changed = true
      }
      if (ws && action) {
        if (action.type === 'hello') {
          if (action.create && game.host !== action.key) {
            ws.send(JSON.stringify({ collision: true }))
            return
          }
        } else {
          const key = this.seats.get(ws)
          check(key, 'Reconnect to your room.')
          act(game, key, action, now)
          changed = true
        }
      }
      if (changed) {
        try {
          const saved = await put(path, JSON.stringify(game), {
            access: 'private', ttlDays: 1, ifMatch: etag, contentType: 'application/octet-stream',
          })
          etag = saved.etag
        } catch (e) {
          // Concurrent actions may land on different instances. Re-read and
          // validate this action against the winner before trying again.
          if (e instanceof BlobPreconditionFailedError || (!etag && attempt === 0)) {
            await new Promise(resolve => setTimeout(resolve, 40 + Math.random() * 80))
            continue
          }
          throw e
        }
      }
      if (ws?.readyState === WebSocket.OPEN && action?.type === 'hello') this.seats.set(ws, action.key)
      for (const [client, key] of this.seats) {
        if (client.readyState !== WebSocket.OPEN || (client !== ws && this.version === etag)) continue
        try {
          client.send(JSON.stringify({ state: view(game, key, Date.now()) }))
        } catch (e) {
          if (!(e instanceof GameError)) throw e
          fail(client, e.message, true)
        }
      }
      this.version = etag
      this.deadline = game.deadline || game.expires
      return
    }
    throw new GameError('Room busy. Please try again.')
  }
}

const server = createServer((_, res) => res.writeHead(426).end('WebSocket required'))
const sockets = new WebSocketServer({ server, maxPayload: 8192 })
sockets.on('connection', (ws, req) => {
  const code = new URL(req.url!, 'http://localhost').searchParams.get('room') ?? ''
  if (!/^[A-Z]{4}$/.test(code)) return ws.close(1008)
  let room: Room | undefined
  ws.on('error', () => ws.terminate())
  ws.on('close', () => room?.seats.delete(ws))
  ws.on('message', raw => {
    try {
      const action: Message = JSON.parse(raw.toString())
      check(action && typeof action === 'object')
      if (action.type === 'hello') {
        check(!room && typeof action.key === 'string' && /^[a-f0-9]{32}$/.test(action.key))
        room = rooms.get(code) ?? new Room(code)
        rooms.set(code, room)
      }
      check(room)
      room.enqueue(ws, action)
    } catch {
      fail(ws, 'Invalid room message.', true)
    }
  })
})
export default server

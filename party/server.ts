import type * as Party from 'partykit/server'
import type { Action, Hello } from '../src/rules'
import { act, check, create, GameError, tick, view } from './game'

type Game = ReturnType<typeof create>
type Seat = { key: string }

function error(socket: Party.Connection, message: string, fatal = false) {
  socket.send(JSON.stringify({ error: message, fatal }))
}

export default class RoomServer implements Party.Server {
  readonly room: Party.Room
  constructor(room: Party.Room) { this.room = room }

  private send(socket: Party.Connection<Seat>, game: Game) {
    if (!socket.state) return
    try {
      socket.send(JSON.stringify({ state: view(game, socket.state.key, Date.now()) }))
    } catch (e) {
      if (e instanceof GameError) error(socket, e.message, true)
      else if (socket.readyState === 1) throw e
    }
  }

  private async save(game: Game) {
    const wake = Math.min(game.expires, game.deadline || Infinity)
    await Promise.all([this.room.storage.put('sf-properties-v1', game), this.room.storage.setAlarm(wake)])
    for (const socket of this.room.getConnections<Seat>()) this.send(socket, game)
  }

  private async load(now: number) {
    const game = await this.room.storage.get<Game>('sf-properties-v1')
    if (!game || game.expires > now) return game
    await this.room.storage.delete('sf-properties-v1')
    for (const socket of this.room.getConnections<Seat>()) {
      if (!socket.state) continue
      socket.setState(null)
      error(socket, 'This room expired. Start a fresh game!', true)
    }
  }

  async onAlarm() {
    const now = Date.now()
    const game = await this.load(now)
    if (!game) return
    tick(game, now)
    await this.save(game)
  }

  async onMessage(raw: string | ArrayBuffer | ArrayBufferView, socket: Party.Connection<Seat>) {
    try {
      check(typeof raw === 'string' && raw.length <= 8192, 'Invalid message.')
      const action: Hello | Action = JSON.parse(raw)
      check(action && typeof action === 'object', 'Invalid message.')
      const now = Date.now()
      const game = await this.load(now)
      if (action.type === 'hello') {
        check(/^[A-Z]{4}$/.test(this.room.id) && typeof action.key === 'string'
          && /^[a-f0-9]{32}$/.test(action.key), 'Invalid room or seat.')
        if (action.create && game && game.host !== action.key) {
          socket.send(JSON.stringify({ collision: true }))
          return
        }
        if (!game && !action.create) return error(socket, 'Room not found. Check the code or ask for a new link.', true)
        socket.setState({ key: action.key })
        if (!game) return await this.save(create(action.key, now))
        return this.send(socket, game)
      }
      check(game && socket.state, 'Reconnect to your room.')
      act(game, socket.state.key, action, now)
      await this.save(game)
    } catch (e) {
      if (e instanceof GameError) error(socket, e.message, !socket.state)
      else if (e instanceof SyntaxError) error(socket, 'Invalid message.')
      else {
        console.error(JSON.stringify({ event: 'room_update_failed', type: e instanceof Error ? e.name : 'unknown' }))
        error(socket, 'Room update failed. Please reconnect.', true)
      }
    }
  }
}

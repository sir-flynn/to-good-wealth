import type { ClientMessage, ServerMessage } from './protocol'

const HANDSHAKE_MS = 8_000
const FIRST_DELAY_MS = 500
const LONGEST_DELAY_MS = 10_000
const STEADY_MS = 5_000 // a connection this old was a good one, so the next drop starts from the shortest delay
const DOUBTFUL_MS = 10_000 // after this long in the background a phone's socket may be dead without knowing it

// Closed on purpose by the server, so reconnecting would be wrong.
export const PLAYING_ELSEWHERE = 4001
export const ROOM_CLOSED = 4002
export const REMOVED = 4003
export const LEFT = 4004
export const ASLEEP = 4005
const FINAL = new Set([PLAYING_ELSEWHERE, ROOM_CLOSED, REMOVED, LEFT, ASLEEP])

export interface Handlers {
  onOpen: () => void
  onMessage: (message: ServerMessage) => void
  onDown: (failures: number) => void
  onDismissed: (code: number) => void
}

export type Socket = ReturnType<typeof createSocket>

/** The front desk reads the room, to pick the release it is played on. A new room has no code yet, and gets the newest. */
export const socketUrl = (code?: string) =>
  `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws${code ? `?room=${code}` : ''}`

/** One lasting link to a room, made of as many WebSockets as it takes. Give no code for a room that is yet to be created. */
export function createSocket(code: string | undefined, handlers: Handlers) {
  let current: WebSocket | null = null
  let pending: WebSocket | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let openedAt = 0
  let failures = 0

  function discard(ws: WebSocket | null) {
    if (!ws) return
    ws.onopen = ws.onmessage = ws.onclose = null
    ws.close()
  }

  function discardAll() {
    clearTimeout(timer)
    discard(pending)
    discard(current)
    pending = current = null
  }

  function connect() {
    clearTimeout(timer)
    discard(pending)
    const ws = new WebSocket(socketUrl(code))
    pending = ws
    timer = setTimeout(retryLater, HANDSHAKE_MS)

    ws.onopen = () => {
      clearTimeout(timer)
      discard(current)
      current = ws
      pending = null
      openedAt = Date.now()
      handlers.onOpen()
    }
    ws.onmessage = ({ data }: MessageEvent<string>) => handlers.onMessage(JSON.parse(data) as ServerMessage)
    ws.onclose = ({ code }) => {
      const replacementOnItsWay = current === ws && pending !== null
      if (FINAL.has(code)) {
        discardAll()
        handlers.onDismissed(code)
      } else if (replacementOnItsWay) current = null
      else retryLater()
    }
  }

  function retryLater() {
    if (current && Date.now() - openedAt > STEADY_MS) failures = 0
    discardAll()
    failures += 1
    const delay = Math.min(LONGEST_DELAY_MS, FIRST_DELAY_MS * 2 ** (failures - 1))
    timer = setTimeout(connect, delay * (0.5 + Math.random() / 2))
    handlers.onDown(failures)
  }

  connect()

  return {
    send(message: ClientMessage) {
      if (current?.readyState === WebSocket.OPEN) current.send(JSON.stringify(message))
    },
    /** Skips the wait when the page returns, and replaces a socket that may have died while it was away. */
    wake(hiddenMs: number) {
      const healthy = current?.readyState === WebSocket.OPEN
      if (healthy && hiddenMs < DOUBTFUL_MS) return
      failures = 0
      connect()
    },
    /** The room now has a code, which reconnecting needs. */
    settle(room: string) {
      code = room
    },
    /** Lets somebody else deal with whatever arrives from now on. */
    handOver(next: Handlers) {
      handlers = next
    },
    retryLater,
    close: discardAll,
  }
}

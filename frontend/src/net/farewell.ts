import type { ServerMessage } from './protocol'
import type { Session } from './session'
import { createSocket, type Handlers, type Socket } from './socket'

/**
 * Sees a departure through. The seat is only given up once the server has heard, and until then this keeps trying on its own
 * link, so leaving while offline does not strand a ghost at the table. The page moves on without waiting.
 */
export function sayFarewell(url: string, session: Session, onDone: () => void, link?: { socket: Socket; seated: boolean }) {
  let socket: Socket

  function finish() {
    socket.close()
    onDone()
  }

  const handlers: Handlers = {
    onOpen: () => socket.send({ type: 'rejoin', ...session }),
    onMessage(message: ServerMessage) {
      if (message.type === 'joined') socket.send({ type: 'leave' })
      else if (message.type === 'error') {
        if (message.code === 'rate_limited' || message.code === 'server_full') socket.retryLater()
        else finish() // the room or the seat has gone already
      }
    },
    onDown: () => {},
    onDismissed: finish,
  }

  if (link) {
    socket = link.socket
    socket.handOver(handlers)
    if (link.seated) socket.send({ type: 'leave' })
  } else {
    socket = createSocket(url, handlers)
  }
}

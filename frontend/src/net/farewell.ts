import type { ServerMessage } from './protocol'
import { noteDeparture, settleDeparture, type Session } from './session'
import { createSocket, type Handlers, type Socket } from './socket'

/**
 * Sees a departure through. The seat is only given up once the server has heard, and until then this keeps trying on its own
 * link, so leaving while offline does not strand a ghost at the table. The page moves on without waiting.
 */
export function sayFarewell(session: Session, link?: { socket: Socket; seated: boolean }) {
  let socket: Socket

  function finish() {
    socket.close()
    settleDeparture(session)
  }

  const handlers: Handlers = {
    onOpen: () => socket.send({ type: 'rejoin', code: session.code, token: session.token }),
    onMessage(message: ServerMessage) {
      if (message.type === 'joined') socket.send({ type: 'leave' })
      else if (message.type === 'moved') {
        const seat = { code: message.code, token: message.token } // the table has taken them along, so leave from there
        noteDeparture(seat)
        finish()
        sayFarewell(seat)
      } else if (message.type === 'error' && message.code !== 'closing') {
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
    socket = createSocket(session.code, handlers)
  }
}

import { reloadIfReplaced } from '../newRelease'
import { sayFarewell } from './farewell'
import { onForeground } from './foreground'
import { invitedRoom, showRoom } from './invite'
import { leaveNotice, takeNotice } from './notice'
import type { ClientMessage, GameState, ServerMessage } from './protocol'
import { ENDED, EVICTED, explainGreeting, OFFLINE, SEAT_LOST, TAKEN, UNREACHABLE, type Greeting } from './refusals'
import {
  departures, forgetSession, knownSessions, noteDeparture, releaseSession, saveSession, settleDeparture, type Session,
} from './session'
import { createSocket, PLAYING_ELSEWHERE, REMOVED, type Socket } from './socket'
import { createTabs } from './tabs'

export interface ConnectionState {
  status: 'idle' | 'connecting' | 'open' | 'reconnecting'
  state: GameState | null
  myId: string | null
  error: string | null
}

const FIRST_CONTACT_TRIES = 3

const socketUrl = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`

/** Turns the raw socket into a seat at a table: entering, returning to it after a drop, and leaving. */
export function createConnection(set: (patch: Partial<ConnectionState>) => void) {
  let socket: Socket | null = null
  let session: Session | null = null
  let greeting: Greeting | null = null
  let awaiting = false // we have introduced ourselves on a new socket and the server has yet to answer
  let seated = false // the server knows us, so moves can be sent
  let played = false // we have held this seat since the page loaded

  const tabs = createTabs({
    myToken: () => session?.token ?? null,
    onTaken: () => stepAside(),
  })

  function reset(error: string | null = null) {
    socket?.close()
    socket = session = greeting = null
    awaiting = seated = played = false
    set({ status: 'idle', state: null, myId: null, error })
  }

  function stepAside() {
    releaseSession()
    reset(TAKEN)
  }

  function open() {
    socket?.close()
    seated = false
    set({ status: 'connecting', error: null })
    socket = createSocket(socketUrl(), { onOpen: introduce, onMessage: receive, onDown: drop, onDismissed: dismiss })
  }

  function introduce() {
    awaiting = true
    if (session) socket?.send({ type: 'rejoin', ...session })
    else if (greeting) socket?.send(greeting)
  }

  function drop(failures: number) {
    seated = false
    if (played) set({ status: 'reconnecting' })
    else if (greeting && failures >= FIRST_CONTACT_TRIES) reset(UNREACHABLE)
  }

  function dismiss(code: number) {
    if (code === PLAYING_ELSEWHERE) stepAside()
    else endGame(code === REMOVED ? EVICTED : ENDED)
  }

  /**
   * The server may be a newer release than this page. This waits for the answer to a rejoin, because a reload before it would
   * lose the reason a seat has gone. That reason is carried across, unless the player has since moved on to another game.
   */
  function catchUp(reason: string | null = null) {
    void reloadIfReplaced(() => {
      if (greeting) return false
      if (reason && !session) leaveNotice(reason)
      return true
    })
  }

  function endGame(reason: string) {
    if (session) forgetSession(session)
    showRoom(null)
    reset(reason)
  }

  function receive(message: ServerMessage) {
    switch (message.type) {
      case 'joined': {
        const returning = !greeting
        session = { code: message.code, token: message.token }
        greeting = null
        awaiting = false
        seated = played = true
        saveSession(session)
        tabs.announce(session.token)
        showRoom(session.code)
        set({ status: 'open', myId: message.playerId, error: null })
        if (returning) catchUp()
        break
      }
      case 'state':
        set({ state: message.state })
        break
      case 'error':
        refuse(message)
    }
  }

  function refuse(refusal: Extract<ServerMessage, { type: 'error' }>) {
    if (!awaiting) {
      set({ error: refusal.message })
    } else if (greeting) {
      reset(explainGreeting(greeting, refusal))
    } else if (refusal.code === 'rate_limited' || refusal.code === 'server_full') {
      socket?.retryLater()
    } else if (refusal.code === 'no_room') {
      endGame(ENDED)
      catchUp(ENDED)
    } else if (session) {
      forgetSession(session)
      reset(SEAT_LOST)
      catchUp(SEAT_LOST)
    }
  }

  function leave() {
    if (session) {
      const leaving = session
      forgetSession(leaving)
      noteDeparture(leaving)
      sayFarewell(socketUrl(), leaving, () => settleDeparture(leaving), socket ? { socket, seated } : undefined)
      socket = null
    }
    showRoom(null)
    reset()
  }

  /** Returns to the seat this tab, or a closed one, was in. An invite to a different room comes first. */
  async function resume() {
    const invited = invitedRoom()
    const candidates = knownSessions().filter((s) => !invited || s.code === invited)
    if (!candidates.length) return
    set({ status: 'connecting' })
    const inUse = await tabs.tokensInUse()
    if (greeting) return
    session = candidates.find((s) => !inUse.has(s.token)) ?? null
    if (session) open()
    else reset()
  }

  return {
    start() {
      onForeground((hiddenMs) => socket?.wake(hiddenMs))
      for (const session of departures()) sayFarewell(socketUrl(), session, () => settleDeparture(session))
      const notice = takeNotice()
      if (notice) set({ error: notice }) // this tab's game is over, so it does not go looking for another seat
      else void resume()
    },
    send(message: ClientMessage) {
      if (message.type === 'create' || message.type === 'join') {
        session = null
        greeting = message
        open()
      } else if (message.type === 'leave') {
        leave()
      } else if (seated) {
        socket?.send(message)
      } else {
        set({ error: OFFLINE })
      }
    },
  }
}

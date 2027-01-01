import { isReloading, otherPageAt, reloadIfReplaced, reloadOnPurpose } from '../newRelease'
import { carry, dropCarried, takeCarried, type Entry } from './carried'
import { sayFarewell } from './farewell'
import { onForeground } from './foreground'
import { happenedSince, newestOf } from './happenings'
import { invitedRoom, roomPath, showRoom } from './invite'
import { leaveNotice, takeNotice } from './notice'
import { setApart } from './apart'
import { putTogether } from './own'
import type { ClientMessage, GameState, Happening, Letters, Mine, ServerMessage } from './protocol'
import { ENDED, EVICTED, explainGreeting, OFFLINE, seatLost, TAKEN, UNREACHABLE, type Greeting } from './refusals'
import {
  departures, forgetSession, knownSessions, noteDeparture, releaseSession, saveSession, type Session,
} from './session'
import { ASLEEP, createSocket, PLAYING_ELSEWHERE, REMOVED, type Socket } from './socket'
import { createTabs } from './tabs'

export interface ConnectionState {
  status: 'idle' | 'connecting' | 'open' | 'reconnecting'
  state: GameState | null
  mine: Mine | null // what only this player may see
  letters: Letters | null // theirs from the Ministry, once they have asked for them
  happened: Happening[] // what came with this state that the page has not shown. Nothing on arriving or coming back
  myId: string | null
  bed: string | null // the code of the game this player has gone to bed from, while the page says good night
  newSeat: boolean // just taken, not come back to, until the lobby has seen to it
  error: string | null
  warning: string | null // from a server about to stop. Unlike an error it stays through moves and reconnections
}

const FIRST_CONTACT_TRIES = 3
const MOST_RELOADS = 2 // on the way to one seat: if that has not brought the right page, more will not

/** Turns the raw socket into a seat at a table: entering, returning to it after a drop, and leaving. */
export function createConnection(set: (patch: Partial<ConnectionState>) => void) {
  let socket: Socket | null = null
  let session: Session | null = null
  let greeting: Greeting | null = null
  let awaiting = false // we have introduced ourselves on a new socket and the server has yet to answer
  let seated = false // the server knows us, so moves can be sent
  let played = false // we have held this seat since the page loaded
  let moving = false // the table is on its way to a newer release, and the end of its last game is still on show
  let arriving: string | null = null // who we are there, once its first state replaces that game
  let shown: number | null = null // the latest thing the board was told, or null for a page that has just arrived
  let asleep: Session | null = null // the seat they went to bed from, for as long as the page says good night
  let choice = 0 // counts what the player and the server decide, so that a slow check can tell it has been overtaken

  const tabs = createTabs({
    myToken: () => session?.token ?? null,
    onTaken: () => stepAside(),
  })

  function reset(error: string | null = null) {
    choice += 1
    dropCarried()
    socket?.close()
    socket = session = greeting = asleep = null
    awaiting = seated = played = moving = false
    set({ status: 'idle', state: null, mine: null, letters: null, happened: [], myId: null, bed: null, newSeat: false, error, warning: null })
  }

  function stepAside() {
    releaseSession()
    reset(TAKEN)
  }

  /**
   * Goes to a seat, by way of the page that belongs to it: the room may be on another release than the one this page came with,
   * and the two must never meet. If that means a reload, the new page finishes what was begun here.
   */
  async function enter(entry: Entry, reloads = 0) {
    const mine = ++choice
    socket?.close()
    socket = null
    awaiting = seated = false
    session = entry.type === 'rejoin' ? { code: entry.code, token: entry.token, was: entry.was } : null
    greeting = entry.type === 'rejoin' ? null : entry
    asleep = null
    set({ error: null, warning: null, bed: null, ...(!moving && { status: 'connecting' }) })

    const code = entry.type === 'create' ? undefined : entry.code
    const other = reloads < MOST_RELOADS ? await otherPageAt(roomPath(code ?? null)) : null
    if (mine !== choice) return
    if ((other || isReloading()) && carry(entry, reloads + 1)) {
      showRoom(code ?? null)
      reloadOnPurpose(other)
    } else {
      socket = createSocket(code, { onOpen: introduce, onMessage: receive, onDown: drop, onDismissed: dismiss })
    }
  }

  function introduce() {
    awaiting = true
    if (session) socket?.send({ type: 'rejoin', code: session.code, token: session.token })
    else if (greeting) socket?.send(greeting)
  }

  function drop(failures: number) {
    seated = false
    if (played) set({ status: 'reconnecting' })
    else if (greeting && failures >= FIRST_CONTACT_TRIES) reset(UNREACHABLE)
  }

  /** The seat stays theirs, so its key is kept for when they come back. */
  function goodNight() {
    const seat = session
    reset()
    asleep = seat
    set({ bed: seat?.code ?? null })
  }

  function dismiss(code: number) {
    if (code === ASLEEP) return goodNight()
    if (code === PLAYING_ELSEWHERE) stepAside()
    else endGame(code === REMOVED ? EVICTED : ENDED)
  }

  /**
   * The server here may have been replaced since this page came. This waits for its answer, because a reload before that would
   * lose the reason a seat has gone. The reason is carried across, unless the player has since moved on to something else.
   */
  function catchUp(reason: string | null = null) {
    const mine = choice
    void reloadIfReplaced(() => {
      if (mine !== choice) return false
      if (reason) leaveNotice(reason)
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
        session = { code: message.code, token: message.token, was: session?.was }
        const newSeat = greeting !== null
        greeting = null
        awaiting = false
        shown = null
        seated = played = true
        saveSession(session)
        tabs.announce(session.token)
        socket?.settle(session.code)
        showRoom(session.code)
        arriving = moving ? message.playerId : null // the last game knew them by another id
        set({ status: 'open', error: null, letters: null, newSeat, ...(!moving && { myId: message.playerId }) })
        catchUp()
        break
      }
      case 'state': {
        const told = setApart({ state: message.state, own: message.mine })
        set({
          ...putTogether(told.state, told.own), happened: happenedSince(shown, message.state.happenings),
          ...(!message.mine?.letters && { letters: null }), // a new game, which begins with none
          ...(arriving && { myId: arriving }),
        })
        shown = newestOf(message.state.happenings, shown)
        if (arriving) moving = false
        arriving = null
        break
      }
      case 'letters':
        set({ letters: { letters: message.letters, older: message.older } })
        break
      case 'moved':
        if (greeting?.type === 'join') { // by an old link, so there is no seat yet
          void enter({ ...greeting, code: message.code })
        } else if (session && message.token) {
          const was = [...(session.was ?? []), session.code]
          forgetSession(session)
          session = { code: message.code, token: message.token, was }
          saveSession(session)
          showRoom(session.code)
          moving = played
          void enter({ type: 'rejoin', ...session })
        }
        break
      case 'error':
        refuse(message)
    }
  }

  function refuse(refusal: Extract<ServerMessage, { type: 'error' }>) {
    if (refusal.code === 'closing') {
      set({ warning: refusal.message })
    } else if (!awaiting) {
      set({ error: refusal.message })
    } else if (greeting) {
      reset(explainGreeting(greeting, refusal))
    } else if (refusal.code === 'rate_limited' || refusal.code === 'server_full') {
      socket?.retryLater()
    } else if (refusal.code === 'no_room') {
      endGame(ENDED)
      catchUp(ENDED)
    } else if (session) {
      const reason = seatLost(session.code)
      forgetSession(session)
      reset(reason)
      catchUp(reason)
    }
  }

  function leave() {
    if (session) {
      const leaving = session
      forgetSession(leaving)
      noteDeparture(leaving)
      sayFarewell(leaving, socket ? { socket, seated } : undefined)
      socket = null
    }
    showRoom(null)
    reset()
  }

  /** Returns to the seat this tab, or a closed one, was in. An invite to a different room comes first. */
  async function resume() {
    const invited = invitedRoom()
    const candidates = knownSessions().filter((s) => !invited || s.code === invited || s.was?.includes(invited))
    if (!candidates.length) return
    set({ status: 'connecting' })
    const mine = ++choice
    const inUse = await tabs.tokensInUse()
    if (mine !== choice) return
    const seat = candidates.find((s) => !inUse.has(s.token))
    if (seat) await enter({ type: 'rejoin', ...seat })
    else reset()
  }

  return {
    start() {
      onForeground((hiddenMs) => socket?.wake(hiddenMs))
      for (const session of departures()) sayFarewell(session)
      const notice = takeNotice()
      const carried = takeCarried()
      if (carried) void enter(carried.entry, carried.reloads)
      else if (notice) set({ error: notice }) // this tab's game is over, so it does not go looking for another seat
      else void resume()
    },
    send(message: ClientMessage) {
      if (message.type === 'create' || message.type === 'join') {
        moving = played = false
        void enter(message)
      } else if (message.type === 'leave') {
        leave()
      } else if (message.type === 'rejoin') { // the page never knows its own token, so this is only ever getting up again
        if (asleep) void enter({ type: 'rejoin', ...asleep })
      } else if (seated) {
        socket?.send(message)
      } else if (!moving) {
        set({ error: OFFLINE })
      }
    },
  }
}

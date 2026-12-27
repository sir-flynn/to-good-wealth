export interface Session {
  code: string
  token: string
  was?: string[] // codes the same table had before it moved, which old invitations still carry
}

const TAB_KEY = 'tgw-session'
const BROWSER_KEY = 'tgw-recent-sessions'
const LEAVING_KEY = 'tgw-leaving'
const REMEMBERED = 4

/** Storage throws in some private windows; the game still works there, only without coming back after a reload. */
function read<T>(storage: () => Storage, key: string): T | null {
  try {
    return JSON.parse(storage().getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

function write(storage: () => Storage, key: string, value: unknown) {
  try {
    storage().setItem(key, JSON.stringify(value))
  } catch {
    // Nothing to do: see read.
  }
}

const tab = () => sessionStorage
const browser = () => localStorage

/** Seats this tab could return to, best first: its own, then those held by tabs that may since have closed. */
export function knownSessions(): Session[] {
  const own = read<Session>(tab, TAB_KEY)
  const recent = read<Session[]>(browser, BROWSER_KEY) ?? []
  return own ? [own, ...recent.filter((s) => s.token !== own.token)] : recent
}

export function saveSession(session: Session) {
  const others = (read<Session[]>(browser, BROWSER_KEY) ?? []).filter((s) => s.token !== session.token)
  write(tab, TAB_KEY, session)
  write(browser, BROWSER_KEY, [session, ...others].slice(0, REMEMBERED))
}

/** This tab no longer holds the seat, though another one may. */
export const releaseSession = () => write(tab, TAB_KEY, null)

export function forgetSession({ token }: Session) {
  releaseSession()
  write(browser, BROWSER_KEY, (read<Session[]>(browser, BROWSER_KEY) ?? []).filter((s) => s.token !== token))
}

/** Seats this browser is giving up but the server may not have heard about yet. They outlive the page. */
export const departures = () => read<Session[]>(browser, LEAVING_KEY) ?? []

export const noteDeparture = (session: Session) => write(browser, LEAVING_KEY, [...departures(), session])

export const settleDeparture = ({ token }: Session) =>
  write(browser, LEAVING_KEY, departures().filter((s) => s.token !== token))

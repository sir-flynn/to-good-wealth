import type { Greeting } from './refusals'
import type { Session } from './session'

/** A way to a seat: a new one, or one the player has already. */
export type Entry = Greeting | ({ type: 'rejoin' } & Session)

interface Carried { entry: Entry; reloads: number; at: number }

const KEY = 'tgw-entering'
const STALE_MS = 5 * 60_000 // a tab brought back days later must not start a game by itself

/** Keeps where the player was going while the page reloads. False if the tab cannot keep it. */
export function carry(entry: Entry, reloads: number): boolean {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ entry, reloads, at: Date.now() } satisfies Carried))
    return true
  } catch {
    return false
  }
}

/** The player has changed their mind. */
export function dropCarried() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was kept.
  }
}

/** Where the player was going before the page reloaded, and how many reloads it has taken. It is only ever handed over once. */
export function takeCarried(): Carried | null {
  try {
    const carried = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Carried | null
    dropCarried()
    return carried && Date.now() - carried.at < STALE_MS ? carried : null
  } catch {
    return null
  }
}

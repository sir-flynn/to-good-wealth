import type { DreamId, GameState } from '../net/protocol'
import { DREAM_SPACES } from './spaces'

/** The dream on each plot, in the order of the dream spaces. */
export type Seats = (DreamId | null)[]

/** The dream being looked at closely, and the plot it is shown on. */
export interface Viewing { dreamId: DreamId; plot: number }

/** What stands round the board before there is a game. */
const WELCOME: Seats = ['vegas-modest', 'lake-cabin', 'starbonne', 'aqua', 'finca-cortesin', 'invisible-house']

export const seatsIn = (state: GameState | null): Seats =>
  state ? DREAM_SPACES.map(space => state.outer[space]?.dreamId ?? null) : WELCOME

/**
 * The plot to look at a dream on. While a choice is still being tried out it stays on the plot already in view, so the
 * camera keeps still; once it is settled the camera goes to wherever the server has seated it.
 */
export function look(seats: Seats, viewing: Viewing | null, dreamId: DreamId, settled: boolean): Viewing {
  const seat = seats.indexOf(dreamId)
  const plot = viewing && (!settled || seat < 0) ? viewing.plot : Math.max(0, seat)
  return viewing?.dreamId === dreamId && viewing.plot === plot ? viewing : { dreamId, plot }
}

/** Puts the dream being looked at on its plot, whatever the server has seated there; if it stands elsewhere the two trade places. */
export function withViewed(seats: Seats, viewing: Viewing | null): Seats {
  if (!viewing) return seats
  const { dreamId, plot } = viewing
  const shown = seats.map(seat => (seat === dreamId ? seats[plot] : seat))
  shown[plot] = dreamId
  return shown
}

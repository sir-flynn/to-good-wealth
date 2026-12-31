import { create } from 'zustand'
import type { Destination, Stage } from '../../world'

export interface Away {
  /** The places that can be visited just now. None until the finer globe stands. */
  destinations: Destination[]
  /** The list of them is open. */
  choosing: boolean
  /** The place this player has asked for, while it is made ready and until they set off. The game is theirs as usual meanwhile. */
  getting: Destination | null
  /** It has been made, and they set off as soon as nothing at the table is in the way. */
  ready: boolean
  /** Where this player is on the way to, at, or on the way home from. Null at the board. */
  place: Destination | null
  stage: Stage | null
  /** Pressed on the way: to be home in a moment, or to be wherever they are going at once. */
  wish: 'hurry' | 'arrive' | null
  /** Said once, when a journey could not be made. */
  problem: string | null
}

/** Whether this player's picture is away from the board. The game goes on without it, and nobody else is told. */
export const useAway = create<Away>()(() => ({ destinations: [], choosing: false, getting: null, ready: false, place: null, stage: null, wish: null, problem: null }))

export const choose = (choosing: boolean) => useAway.setState({ choosing, problem: null })
/** Has a place made ready, and goes there once it is. */
export const askFor = (getting: Destination) => useAway.setState({ getting, ready: false, choosing: false, problem: null })
export const stayHere = () => useAway.setState({ getting: null, ready: false })
export const wishFor = (wish: 'hurry' | 'arrive') => useAway.setState({ wish })

import { create } from 'zustand'
import type { Destination, Stage } from '../../world'

export interface Away {
  /** The places that can be visited just now. None until the finer globe stands. */
  destinations: Destination[]
  /** The list of them is open. */
  choosing: boolean
  /** Where this player is on the way to, at, or on the way home from. Null at the board. */
  place: Destination | null
  stage: Stage | null
  /** The maps or the place itself are still being made ready. */
  waiting: boolean
  /** Said once, when a journey could not be made. */
  problem: string | null
}

/** Whether this player's picture is away from the board. The game goes on without it, and nobody else is told. */
export const useAway = create<Away>()(() => ({ destinations: [], choosing: false, place: null, stage: null, waiting: false, problem: null }))

export const choose = (choosing: boolean) => useAway.setState({ choosing, problem: null })

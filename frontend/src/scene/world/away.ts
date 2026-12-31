import { create } from 'zustand'
import type { Destination, Stage } from '../../world'
import { director } from '../camera/director'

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
  /** That has taken so long that something may be wrong. It is still tried. */
  slow: boolean
  /** Said once, when a journey could not be made. */
  problem: string | null
  /** The table waits on this player, or soon moves on without them, so nobody sets off. */
  needed: boolean
}

/** Whether this player's picture is away from the board. The game goes on without it, and nobody else is told. */
export const useAway = create<Away>()(() => ({ destinations: [], choosing: false, place: null, stage: null, waiting: false, slow: false, problem: null, needed: false }))

/** Whether the table needs this player, for the camera and the page alike. */
export function heed(needed: boolean) {
  if (useAway.getState().needed !== needed) useAway.setState({ needed })
  director.setNeeded(needed)
}

/** Sets off for a place. Somebody who is needed stays: a trip kept waiting would take the board from them later, unasked. */
export function visit(placeId: string) {
  if (!useAway.getState().needed) director.ask({ kind: 'place', placeId }, 'asked')
}

export const choose = (choosing: boolean) => useAway.setState({ choosing, problem: null })

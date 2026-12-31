import { create } from 'zustand'
import type { Destination, Stage } from '../../world'
import type { Credit } from '../../world/maps/catalogue'
import { director } from '../camera/director'
import type { Still } from './stills'

/** `table`: it waits on this player, or soon moves on without them. `cut off`: the connection has gone, so their turn could come without their knowing. */
export type Needed = 'table' | 'cut off' | null

export interface Away {
  /** The places that can be visited just now. None until the finer globe stands. */
  destinations: Destination[]
  /** Whose maps the finer globe is made from, and none until it stands. */
  globe: Credit[]
  /** The list of them is open. */
  choosing: boolean
  /** Where this player is on the way to, at, or on the way home from. Null at the board. */
  place: Destination | null
  stage: Stage | null
  /** The maps or the place itself are still being made ready. */
  waiting: boolean
  /** Said once, when a journey could not be made. */
  problem: string | null
  /** A place to have ready for a journey that will begin by itself, and the one that is. */
  coming: string | null
  ready: string | null
  /** The sheet on a phone is folded, because somebody is setting off. */
  folded: boolean
  /** Nobody asked for this journey: it began by itself. */
  itself: boolean
  /** They are to come home the quick way. */
  quick: boolean
  /** The picture shown to somebody for whom nothing is to move. */
  still: Still | null
  /** They have no graphics card, were told that this may be slow, and want it all the same. */
  slowly: boolean
  /** The graphics card has given up, so there are no more journeys. */
  lost: boolean
  /** Why this player has to be at the table, so that nobody sets off who is wanted there. */
  needed: Needed
}

/** Whether this player's picture is away from the board. The game goes on without it, and nobody else is told. */
export const useAway = create<Away>()(() => ({
  destinations: [], globe: [], choosing: false, place: null, stage: null, waiting: false, problem: null,
  coming: null, ready: null, folded: false, itself: false, quick: false, still: null, slowly: false, lost: false, needed: null,
}))

/** How it is at the board, for whenever a journey ends or could not begin. */
export const AT_HOME = { place: null, stage: null, waiting: false, folded: false, itself: false, quick: false } as const

/** Whether this player is needed, for the camera and the page alike. */
export function heed(needed: Needed) {
  if (useAway.getState().needed !== needed) useAway.setState({ needed })
  director.setNeeded(needed !== null)
}

export const choose = (choosing: boolean) => useAway.setState({ choosing, problem: null })

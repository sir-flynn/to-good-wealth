import { type Axes, turnedBy } from '../kit/land/axes'

/** The hotel stands turned a little against the map. u runs along its garden front, and v towards the garden. */
export const TURN = 27 * Math.PI / 180
export const { toMap, toBuilding }: Axes = turnedBy(TURN)

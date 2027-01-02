import type { Spot } from '../../kit/building/Faces'

// The Sulamani temple at Bagan, finished in 1183. Its plan is as it is mapped; nobody gives its heights, so these are read from photographs
// against the plan. Its walls do not lie quite east and west: u runs to 84 degrees from north, and v to 174. Metres.

/** Degrees that the place is turned from the map, anticlockwise. */
export const TURN = 6
const RAD = Math.PI / 180
/** A spot so many metres from the middle of the temple, in degrees from true north. */
export const from = (metres: number, bearing: number): Spot => [Math.sin((bearing + TURN) * RAD) * metres, -Math.cos((bearing + TURN) * RAD) * metres]

/** Half its breadth and depth, the porches in the middle of its sides, and the hall before the east one. */
export const [HALF_U, HALF_V] = [26.5, 27]
export const PORCH = { half: 7, out: 4 }
export const HALL = { half: 14.75, out: 13.5 }
/** The brick platform it stands on. */
export const PLATFORM = { high: 1.2, wide: 3 }
/** Heights: the cornice of the lower storey, the floor and the cornice of the upper one, the foot of the tower, of its spire, and the tip. */
export const [LOWER, UPPER, EAVES, TOWER, SPIRE, TIP] = [11, 20, 28, 37, 49, 58]
/** Half the breadth of each terrace: three over the lower storey, and three over the upper. */
export const LOW_TERRACES = [23.3, 20, 17]
export const UPPER_HALF = 14.5
export const HIGH_TERRACES = [12, 9.4, 6.8]
export const UPPER_PORCH = { half: 4.5, out: 2.5 }

/** Half of what the wall round it encloses, and its gatehouses. */
export const [WALL_U, WALL_V, WALL_HIGH] = [91.5, 83, 2.6]
/** The road in the west, and the pond to the south with the mound beside it from which people watch the sun rise. */
export const ROAD = -102
export const POND = { middle: from(224, 193), wide: 42.5, deep: 39 }
export const SMALL_POND = { middle: from(130, 66), wide: 22, deep: 20 }
export const MOUND = { middle: from(279, 194.5), top: 7, high: 9.3 }

/** Whoever stands on the mound and looks to the temple: so far to the right of its middle and so far on from it. */
export const onLook = (right: number, on: number): Spot => {
  const [u, v] = MOUND.middle
  const way = Math.atan2(-u, v)
  return [u + Math.cos(way) * right + Math.sin(way) * on, v + Math.sin(way) * right - Math.cos(way) * on]
}

/** Colours as they are in even light. */
export const C = {
  brick: '#8f6350', fresh: '#9f7360', stucco: '#cda27a', worn: '#8a7c6c', tower: '#b48c69', dark: '#3a241c', black: '#140d0b', gold: '#c9963c', white: '#d9d2c2',
  earth: '#b9906a', straw: '#b59a62', sand: '#c9a980', leaf: '#8a8a4e',
} as const


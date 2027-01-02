import type { Spot } from '../../kit/building/Faces'

// Our own house from the board at its full size: thirteen metres to each unit there, and nothing of any real house. u runs to the right as
// seen from the lawn, v from the house towards the lawn and the gallop, and y up from the grass.

/** Degrees that the axes are turned, so that the garden front lies along u. */
export const TURN = 60
/** Two wings, each so far from the middle, and how far back the range between them stands. */
export const WING = { middle: 6.1, half: 3.1, back: -4.875, front: 4.875 }
export const RANGE = { half: 3, back: -4.35, front: 1.875 }
export const [PLINTH, FLOOR, CEILING, UPPER, EAVES, RIDGE] = [0.6, 0.3, 3.2, 3.5, 6.4, 11] as const
/** Each wing's round bay: six flat faces on nearly half a circle. */
export const BAY = { radius: 2.15, faces: 6, sweep: 1.4, cone: 1.75 }
export const SUNROOM = { from: 9.2, to: 13.1, back: -0.84, front: 3.96, high: 3.1, corner: 1.56 }

export const TERRACE = { from: -12.6, to: 14.4, back: 4.875, front: 10.4, high: 0.25 }
export const LAWN = { from: -15, to: 15, back: 10.4, front: 32.8 }
/** The gap in the yew at the foot of the lawn, where somebody stands to see the horses go by. */
export const GAP = { middle: -0.6, half: 5.6, at: 33.3 }
/** The gravel before the front door, on the far side of the house. */
export const SWEEP = { middle: [-0.5, -11.6] as Spot, wide: 11.5, deep: 6.4 }
/** The beeches on the brow. */
export const CLUMP: Spot = [66, -82]

export const [CREAM, BAND, BRICK, GREEN, TILE, CAPPING, WHITE] = ['#e6d5b6', '#ebe2cf', '#98543f', '#2b4138', '#70432f', '#86503a', '#e6e6e0']
export const [FLAGS, COPING, YEW] = ['#c6b99c', '#d2c7ae', '#41603a']

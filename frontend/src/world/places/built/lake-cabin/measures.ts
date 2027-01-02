import type { Spot } from '../../kit/building/Faces'

// A cabin of our own in metres, from the dream on the board at its full size. v is towards the water, in direction 262, and u runs along the
// shore, to the right of whoever looks at the cabin from the lake. Nought is the bench that the cabin stands on.

/** Degrees that turn east and south into u and v. */
export const TURN = -82
/** The lake, and its bed as the ground has it. What is seen through the water is worked out in its finish. */
export const LAKE = -5
export const BED = 0.8
/** From a height over the lake to one over its bed, as a camera's are counted. */
export const wet = (high: number) => high + BED

/** The cabin: half its width, its back wall, its front wall, the edge of its porch, its floor, the top of its walls and of its roof. */
export const [HALF, BACK, FRONT, PORCH] = [4, -4, 2, 4.6]
export const [FLOOR, EAVES, RISE] = [1, 4.5, 3.2]
export const LOG = 0.195
/** Windows of the front as their middle, width, foot and top over the floor; and those of the sides and the back along their wall. */
export const DOOR = { s: 0, w: 1.05, y0: 0, y1: 2.4 }

/** The dock: its middle, where it begins and ends, and the platform at its end. All of it lies so high over the lake. */
export const DOCK = { u: -5, half: 1.05, from: 18.6, to: 32, deck: 0.65 }
export const END = { u0: -9.9, u1: -3.7, v0: 32, v1: 35.1 }
/** The middle of the plane on the water, and how far its nose is turned from straight out. */
export const PLANE = { u: -0.35, v: 33.4, turn: -18 }
export const ANGLER: Spot = [-8.1, 35.1]
export const FLOAT: Spot = [-8.9, 38.4]
export const TROUT: Spot = [-17.5, 33.5]
export const CANOE = { u: -7.6, v: 26.6, turn: 6 }
export const FIRE: Spot = [9.4, 18.4]
/** Stones that the lake hardly covers, a little way out, where somebody arrives. looks.ts says the same of its bed. */
export const SHOAL: Spot = [16.9, 45]
/** Logs that the lake has washed up: from u and so far from the water, to u and so far, and how thick. looks.ts darkens the beach under them. */
export const DRIFT = [[3.5, -3.4, 11.5, -4.3, 0.2], [-19, -2.6, -12.6, -3.8, 0.2], [19.5, -3.1, 25.5, -4.4, 0.24], [13.4, -1.6, 16.2, -2.7, 0.1], [-27, -3.9, -22.4, -3.1, 0.13], [33, -3, 40, -3.8, 0.2], [-43, -3.2, -36, -4, 0.2]] as const
/** The flat stones from the porch, and the steps of log down to the beach. */
export const STEPS = { u0: -1.6, v0: 7.6, u1: -4.6, v1: 15.6, count: 14 }

/** The edge of the water near the cabin. The finishes of the beach and of the lake say the same: see looks.ts. */
export const shore = (u: number) => 24 + 1.5 * Math.sin(u * 0.09) + 0.8 * Math.sin(u * 0.23 + 1)
/** How wide the land about the cabin is ours to shape, along the shore either way. */
export const OURS = 62

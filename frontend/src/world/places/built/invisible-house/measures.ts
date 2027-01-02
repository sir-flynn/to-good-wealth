import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'

// An invented house, in metres: nothing here was measured anywhere. It grew from our own model on the board, drawn out until it reads as a
// line. u runs along its long front from left to right, v from the house towards whoever arrives, and y is up from the ground at its left.

/** Degrees that its axes are turned, so that the long front looks at the sunrise. */
export const TURN = 75
export const [LEFT, RIGHT, BACK, FRONT] = [-21, 21, -3.15, 3.15]
/** The underside of the pale slab, the floor, the head of the glass, and the flat roof. */
export const [SLAB, FLOOR, HEAD, TOP] = [0.27, 0.6, 5.08, 5.2]
/** Fourteen panes to a side. */
export const PANE = 3
export const PANES = (RIGHT - LEFT) / PANE
/** The stretch of the front that stands open, and the lower head of its room. */
export const OPEN: Spot = [-9, 0]
export const CEILING = 4.66
/** The slit of clear glass in the back of the room, and the front door, which is one of the panes at the back. */
export const SLIT: Spot = [-6, -3]
export const DOOR: Spot = [3.9, 5.1]
/** The solid foot under the left of it, and the pairs of columns under the rest. */
export const BASE: Spot = [-20, -3]
export const COLUMNS = [1.5, 9, 16.5]
/** Two steps before the opening: from, to, how far out, and how high. */
export const STEPS = [{ from: -11, to: 1.7, out: 2.7, top: 0.38 }, { from: -10.2, to: 0.8, out: 4.3, top: 0.16 }] as const
/** Pots that stand on the upper step: how high their feet stand, and how wide they are. */
export const POTS = [{ u: -10.2, v: 5.1, y: 0.38, r: 0.34 }, { u: -9.55, v: 5.35, y: 0.38, r: 0.22 }, { u: 1, v: 4.9, y: 0.38, r: 0.3 }] as const
export const DECK = { from: LEFT - 3, to: LEFT }
/** Where somebody walks past. */
export const VISITOR = { u: 1.7, v: 11.2 } as const

/** The ground as it was shaped about the house: level at its left, falling away under its right end, climbing behind and sinking before it. */
export const shaped = (u: number, v: number) => -3.3 * smooth(-4, 19, u) * (1 - 0.35 * smooth(8, 46, v)) - 0.032 * Math.max(0, v - 5) + 0.13 * Math.max(0, -v - 5) - 0.02 * Math.max(0, -u - 24)

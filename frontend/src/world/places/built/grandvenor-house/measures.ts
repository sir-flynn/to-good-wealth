import type { Spot } from '../../kit/building/Faces'

// Grandvenor House, which is invented: the house on the board at its full size, where a unit of the board is twelve metres, in grounds made up
// for it. Metres; u runs to the right of whoever comes through the gate, v towards them, y up from the forecourt.

/** Its block, the part of its front that stands forward, and the wings set back at both ends. */
export const [HALF, FRONT, BACK] = [12.5, 5.15, -5.15]
export const MIDDLE = { half: 5.9, front: FRONT + 0.36 } as const
export const WING = { out: 15.3, front: FRONT - 2.9, back: FRONT - 8.9, cornice: 9, parapet: 10 } as const
/** Heights: the ground floor, the plinth, the white frieze of the middle, the top of the cornice, and that of the parapet. */
export const [FLOOR, PLINTH, FRIEZE, CORNICE, PARAPET] = [0.54, 0.4, 8.2, 9.7, 10.9]
/** The flat brick pillars of the middle part, and the windows, by how far they are from the middle. */
export const PILLARS = [2.6, 5.2]
export const BAYS = { inner: 1.26, middle: 3.9, outer: [7.8, 10.3] } as const
export const LOWER = { foot: 0.66, high: 3 } as const
export const UPPER = { foot: 5.8, high: 2.8, underFrieze: 2.3 } as const
/** The curved porch: its columns, what they carry, and its three steps. */
export const PORCH = { columns: [1.26, 1.98], out: MIDDLE.front + 1.8, head: 3.74, beam: 0.67, half: 2.7, rise: 1.1 } as const
/** The garden side: three bows, a smaller gable, and the terrace before them. */
export const BOWS = { at: [-8.6, 0, 8.6], half: 2.5, out: 2, top: 4.7 } as const
export const TERRACE = { half: 14.4, out: BACK - 4.4, top: 0.48, steps: 3.3 } as const

/** The gate, 48 metres before the house and to the right, and the hedge it stands in. */
export const GATE = { u: 8, v: 48, half: 3.5, pier: 0.45 } as const
/** How far the leaves of the gate stand open, as more than a right angle: the left one, and the right one, which shows its face to whoever arrives. */
export const OPEN = [0.16, -0.32] as const
/** The forecourt: half an oval of gravel, and the line of the drive from its right side to the gate. */
export const COURT = { wide: 12.5, deep: 9.4, from: FRONT } as const
export const DRIVE: readonly Spot[] = [[5, 11.4], [7.6, 16.4], [10.9, 24], [12, 32], [10.4, 40], [GATE.u, GATE.v], [7.2, 53], [7, 59]]
export const DRIVE_WIDE = 4.8
/** The lane outside the gate. */
export const LANE = 62
/** Where the car stands on the court, and which way. */
export const [CAR, CAR_TURN]: [Spot, number] = [[8.6, 9.9], -1.78]
/** Where somebody reads under the pines. */
export const READER: Spot = [-27.2, 19.6]
/** The garden behind: a lawn between hedges. */
export const LAWN = { half: 15, from: TERRACE.out - 1.2, to: TERRACE.out - 46 } as const

/** Brick, the brighter brick of corners and arches, stone, paint, lead, the black of the door and of iron. */
export const [BRICK, RUBBED, STONE, PAINT, LEAD, BLACK, IRON] = ['#96503c', '#ab6446', '#ddd7ca', '#ebe7dc', '#5f656a', '#17191b', '#1a1b1d']
/** What lies in the shade of a ledge, and the undersides of all that is white. */
export const UNDER = '#aaa69d'
export const [BOX, LAUREL, WINE, GRAVEL, SETTS, LAWNS, NEEDLES] = ['#3d5a2c', '#40582f', '#7a2f38', '#c0a884', '#d9d0bd', '#64803f', '#3d4d2d']

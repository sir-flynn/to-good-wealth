import type { Spot } from '../../kit/building/Faces'

// A stable yard of our own, the one on the board at the size that a horse needs: a loose box is 3.65 m across and its door 1.25 m. Metres.
// u runs to the right and v towards whoever arrives, counted from the middle of the yard. Its open side faces 280 degrees.

export const TURN = -100
const RAD = Math.PI / 180
/** A spot so far off in a direction of the compass. */
export const towards = (bearing: number, far: number): Spot => [Math.cos((bearing - 100 - 90) * RAD) * far, Math.cos((bearing - 280) * RAD) * far]

/** Half the width of the cobbles, and half their depth; how deep the three ranges are, and the outer faces of these. */
export const [WIDE, DEEP, RANGE] = [8.25, 6.75, 5.2]
export const [LEFT, RIGHT, BACK, FRONT] = [-WIDE - RANGE, WIDE + RANGE, -DEEP - RANGE, DEEP]
/** Eaves, and how far a roof of 50 degrees climbs over them. */
export const [EAVES, RISE] = [2.9, 3.1]
/** The middles of the three boxes along each side, as v, and of the two beside the tower, as u. */
export const BOXES = [-4.35, -0.3, 3.75]
export const BESIDE = [-5.25, 5.25]
export const DOOR = { wide: 1.25, high: 2.25, half: 1.15 }

/** The tower: half its side, its middle, its eaves, the tips of its gables, the cupola and the vane. */
export const TOWER = { half: 2.3, v: -8.65, eaves: 7.3, tip: 9.75, louvres: [10.15, 11.45], cap: 13.1, vane: 15 } as const
export const ARCH = { half: 1.7, spring: 1.65 }
export const CLOCK = { y: 5.75, radius: 0.84 }

/** The mouth of the yard: how far from its middle the two piers stand, and the wall beside them. */
export const PIER = { u: 2.75, v: FRONT - 0.25, high: 2.1 }

/** The arena, 20 by 40, its long side across the view. A is in the middle of its left end. */
export const ARENA = { left: 0.5, right: 40.5, back: 15.75, front: 35.75 }
export const MIDDLE: Spot = [(ARENA.left + ARENA.right) / 2, (ARENA.back + ARENA.front) / 2]
export const PADDOCK = { left: 18, right: 56, back: -37, front: 8 }
/** The drive, from the lane to the mouth of the yard, and where the horsebox stands. */
export const DRIVE: readonly Spot[] = [[-46, 104], [-26, 74], [-12, 46], [-6.5, 30], [-3.5, 17], [0, 5]]
export const STAND = { u: -17.4, v: 10.2, turn: 0.5 }

export const [STONE, DRESSED, SLATE, RIDGE, SAGE, WHITE, LEAD, IRON] = ['#c9a86e', '#dcc698', '#857a60', '#aa9d7c', '#55705f', '#e6e2d8', '#7d8488', '#26272a']

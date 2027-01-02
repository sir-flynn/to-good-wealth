import type { Spot } from '../../kit/building/Faces'

// The research centre in metres. It is our own idea, as the board has it, at 32 m to a unit of the board's model. u runs along its front and v
// out of it, square with the streets of the campus. Nothing of it is taken from a true building.

/** Degrees anticlockwise that its front, which faces 155, is turned from south. */
export const TURN = 25
/** The floor above the ground, a laboratory from floor to ceiling, the service band over it, and both together. */
export const [FLOOR, LAB, BAND, STOREY, STOREYS] = [0.15, 4.4, 1.2, 5.6, 3]
/** Where the last band ends, and the top of the roof over it. */
export const [HEAD, ROOF] = [FLOOR + STOREY * STOREYS, 17.5]
export const floorOf = (n: number) => FLOOR + STOREY * n
/** An arm is so deep, and reaches as far to the front as to the back. */
export const [DEEP, LONG] = [20, 29]
/** Where the arms bend, and how far their inner faces stand from the middle there: two arms pinched together like a chromosome. */
export const BENDS = [-29, -9.7, 9.7, 29]
const INNER = [11, 7.7, 7, 10.25]
/** How far from the middle the inner face of an arm is, at a place along it. */
export function innerAt(v: number) {
  const i = Math.min(BENDS.length - 2, Math.max(0, BENDS.findIndex((_, n) => v <= BENDS[n + 1])))
  return INNER[i] + (INNER[i + 1] - INNER[i]) * (v - BENDS[i]) / (BENDS[i + 1] - BENDS[i])
}
/** The glass walls at both ends of the street between the arms. */
export const ENDS = 26
/** The round pool before the front, its rim, its water, and the helix in it: the line its strands turn about, its height, and a whole turn. */
export const POOL = { at: [0, 54] as Spot, radius: 7, rim: 0.45, water: 0.3 }
export const HELIX = { radius: 1.6, thick: 0.2, foot: 0.55, high: 9.6, turn: 4.8, apart: 2.55, from: 0.6 }
/** The stone court before the front. Its top lies so high. */
export const COURT = { half: 30, to: 74, top: 0.08 }
/** The garden of remembering, the table under the trees, and the racks along the right arm. */
export const GARDEN: Spot = [-22, 55]
export const TABLE: Spot = [20.5, 50]
/** The street along the front of the plot, and the avenue that passes its west side, both as the middle of the road and half its width. */
export const STREET = { v: 81.6, half: 4.5 }
export const AVENUE = { u: -95, v: -44, half: 6 }
/** How far east the avenue is at a place along the plot. */
export const avenueAt = (v: number) => AVENUE.u - (v - AVENUE.v) * 0.364

/** What lies so many metres off at a true bearing. */
export const bearing = (far: number, degrees: number): Spot => {
  const a = (degrees + TURN) * Math.PI / 180
  return [Math.sin(a) * far, -Math.cos(a) * far]
}

export const [GLASS, STEEL, BRONZE, WHITE, TOWER, COWL, TIMBER, STONE, COPPER] = ['#9fb4b8', '#cdd0d1', '#8a6a48', '#e4e1da', '#c6cacc', '#3d4144', '#b58a5a', '#cfc4b0', '#c0805a']

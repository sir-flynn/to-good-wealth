import type { Ring } from '../net/protocol'
import { ringCount } from './spaces'

export type Vec3 = [number, number, number]

export interface TilePlace {
  position: Vec3
  /** Yaw that turns a piece facing +z along the path. */
  rotation: number
  /** Unit vector on the ground pointing away from the board. */
  out: [number, number]
}

interface RingLayout { across: number; deep: number; pitch: number; top: number }

/** Tiles along x and z, their spacing, and the height of the paving above the water. */
export const RINGS: Record<Ring, RingLayout> = {
  inner: { across: 8, deep: 6, pitch: 1.04, top: 0.38 },
  outer: { across: 10, deep: 8, pitch: 1.2, top: 0.2 },
}

export const JOINT = 0.032
export const STEP_WIDTH = 0.26

const halfSize = ({ across, deep, pitch }: RingLayout): [number, number] => [(across * pitch) / 2, (deep * pitch) / 2]

/** Clockwise from the near left corner: up the left side, along the back, down the right, home along the front. */
export function tileOf(ring: Ring, index: number): TilePlace {
  const { across, deep, pitch, top } = RINGS[ring]
  const n = ringCount(ring)
  const a = across - 1
  const d = deep - 1
  const x = (a * pitch) / 2
  const z = (d * pitch) / 2
  let i = ((index % n) + n) % n
  if (i < d) return { position: [-x, top, z - i * pitch], rotation: Math.PI, out: [-1, 0] }
  i -= d
  if (i < a) return { position: [-x + i * pitch, top, -z], rotation: Math.PI / 2, out: [0, -1] }
  i -= a
  if (i < d) return { position: [x, top, -z + i * pitch], rotation: 0, out: [1, 0] }
  i -= d
  return { position: [x - i * pitch, top, z], rotation: -Math.PI / 2, out: [0, 1] }
}

/** The space under a point on the paving, or null over the water. */
export function tileAt(ring: Ring, x: number, z: number): number | null {
  const layout = RINGS[ring]
  const [hx, hz] = halfSize(layout)
  if (Math.abs(x) >= hx || Math.abs(z) >= hz) return null
  const col = Math.floor((x + hx) / layout.pitch)
  const row = Math.floor((hz - z) / layout.pitch)
  const a = layout.across - 1
  const d = layout.deep - 1
  if (col === 0 && row < d) return row
  if (row === d && col < a) return d + col
  if (col === a && row > 0) return d + a + (d - row)
  if (row === 0 && col > 0) return 2 * d + a + (a - col)
  return null
}

export interface Plot {
  position: Vec3
  rotation: number
  path: [number, number][]
  /** The best angle to look at it from: from the front, with no other dream behind it and the house out of the way. */
  azimuth: number
}

export const PLOT_SCALE = 1.15

/** Where the dreams stand on the water, in the order of their spaces, and the corners of the walkway to each. */
export const DREAM_PLOTS: Plot[] = [
  { position: [-9.1, 0, -2.4], rotation: 0.6, path: [[-6.36, -0.6], [-9.1, -0.6]], azimuth: 0.95 },
  { position: [-5.8, 0, -13.8], rotation: -0.5, path: [[-3, -5.36], [-7.2, -5.36], [-7.2, -12.2]], azimuth: -0.7 },
  { position: [9.2, 0, -14], rotation: -0.35, path: [[0.6, -5.36], [6.6, -5.36], [6.6, -13.5], [7.5, -13.5]], azimuth: -0.3 },
  { position: [12.2, 0, -8], rotation: -0.65, path: [[6.36, 0.6], [7.9, 0.6], [7.9, -7.6], [10.3, -7.6]], azimuth: -1.1 },
  { position: [10.4, 0, -1.7], rotation: -1, path: [[3, 5.36], [9.8, 5.36], [9.8, 0.1]], azimuth: -1.7 },
  { position: [-9.3, 0, 4.9], rotation: 0.8, path: [[-0.6, 5.36], [-7.5, 5.36]], azimuth: 1.2 },
]

export const HOUSE_POSITION: Vec3 = [-0.5, 0, -5.8]
export const HOUSE_SCALE = 0.8
/** Aqualot at anchor, and the best angle to look at her from: over the stern, with nothing but the far shore behind. */
export const AQUALOT = { position: [38, 0, -30] as Vec3, rotation: 2.75, scale: 0.8, azimuth: 0.45 }

export interface TownPlace { position: Vec3; /** Yaw that turns the front of the town, its +z, to the board. */ rotation: number }

const facingBoard = (x: number, z: number): TownPlace => ({ position: [x, 0, z], rotation: Math.atan2(-x, -z) })

/** Board units to a metre of a town's plan, which makes an island about 10 by 7.4. */
export const TOWN_SCALE = 1 / 12
/** No town reaches further than this from the middle of its island, with its piers and moorings. */
export const TOWN_REACH = 5.5
/** Where the players' towns stand, in a wide arc beyond the dreams from left to right. The first is the nearest to where a player looks from. */
export const TOWN_PLACES: TownPlace[] = [
  facingBoard(-26, -11.5), facingBoard(-22.5, -26), facingBoard(-9, -33.5), facingBoard(6.5, -35), facingBoard(20.5, -28), facingBoard(25, -13.5),
]

const GLOBE_RADIUS = 0.65
/** Towards the front of the court, and as large as it can be there without hiding any of the paving behind it. */
export const GLOBE = { position: [0, 0, 1.12] as Vec3, radius: GLOBE_RADIUS, centre: 1.24 * GLOBE_RADIUS }
export const DICE_DECK = { x: 1.98, z: 0.85, width: 1.9, depth: 1.6, top: 0.2 }

/** What somebody left to the whole table stands across the court from the dice, turned a little towards the usual view. */
export const LANDMARK = { x: -DICE_DECK.x, z: DICE_DECK.z, turn: -0.3, scale: 1.15 }

export interface Slot { along: number; across: number; scale: number }

const GRIDS: { upTo: number; along: number[]; across: number[]; scale: number }[] = [
  { upTo: 1, along: [0], across: [-0.2], scale: 1.3 },
  { upTo: 2, along: [0], across: [-0.27, 0.2], scale: 1.2 },
  { upTo: 4, along: [0.26, -0.26], across: [-0.27, 0.2], scale: 0.95 },
  { upTo: Infinity, along: [0.26, -0.26], across: [-0.34, 0, 0.34], scale: 0.8 },
]

/** Where the nth of several pieces stands on one space, in tile widths; a lone piece leaves the icon clear. */
export function slot(index: number, count: number): Slot {
  const grid = GRIDS.find(g => count <= g.upTo) ?? GRIDS[GRIDS.length - 1]
  return {
    along: grid.along[Math.floor(index / grid.across.length) % grid.along.length],
    across: grid.across[index % grid.across.length],
    scale: grid.scale,
  }
}

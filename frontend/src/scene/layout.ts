import { entryOf, GATE_OUT } from '../models/dreams/entries'
import type { SculptureId } from '../models/dreams/load/loadDream'
import type { Ring } from '../net/protocol'
import { curve, type Spot } from './board/line'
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

/** Width of the paving on a causeway, and its height above the water. */
export const CAUSEWAY = { width: 0.8, top: 0.2 }

export interface Plot {
  /** The middle of a dream that is entered at the middle of its side. */
  position: Vec3
  /** The way the gate faces, towards whoever arrives. */
  rotation: number
  /** The middle line of the causeway, from the step round the board to the gate. */
  path: Spot[]
  /** The best angle to look at it from: from the side of its gate, with no other dream behind it and the house out of the way. */
  azimuth: number
}

export const PLOT_SCALE = 1.15
/** From the middle of a dream to its gate, and as much again in the model's own units. */
export const GATE = GATE_OUT * PLOT_SCALE

const DEGREE = Math.PI / 180

/** `out` is the way off the board, and `reach` how firmly the curve keeps to that way and to the gate's. `lean` is how far to one side of the gate to look from. */
function plotAt([x, z]: Spot, { start, out, gate, reach, lean }: { start: Spot; out: Spot; gate: number; reach: Spot; lean: number }): Plot {
  const [nx, nz] = [Math.sin(gate * DEGREE), Math.cos(gate * DEGREE)]
  const end: Spot = [x + nx * GATE, z + nz * GATE]
  const path = curve(start, [start[0] + out[0] * reach[0], start[1] + out[1] * reach[0]], [end[0] + nx * reach[1], end[1] + nz * reach[1]], end)
  return { position: [x, 0, z], rotation: gate * DEGREE, path, azimuth: (gate + lean) * DEGREE }
}

/** Where the dreams stand on the water, in the order of their spaces, and the way to each. */
export const DREAM_PLOTS: Plot[] = [
  plotAt([-16, 0.8], { start: [-6.26, -0.6], out: [-1, 0], gate: 90, reach: [3.2, 3], lean: -18 }),
  plotAt([-14, -10.8], { start: [-3, -5.06], out: [0, -1], gate: 65, reach: [2.8, 5], lean: -38 }),
  plotAt([14.4, -12], { start: [0.6, -5.06], out: [0, -1], gate: -60, reach: [2.8, 7.5], lean: 38 }),
  plotAt([17, -0.8], { start: [6.26, 0.6], out: [1, 0], gate: -90, reach: [3.4, 3.2], lean: -32 }),
  plotAt([13.6, 11.2], { start: [3, 5.06], out: [0, 1], gate: -75, reach: [3.2, 5], lean: -38 }),
  plotAt([-12.6, 12.2], { start: [-0.6, 5.06], out: [0, 1], gate: 75, reach: [3.2, 6], lean: 28 }),
]

/** Where a sculpture stands on a plot, turned and moved along so that its own way in meets the gate. */
export function standingOn({ position: [x, , z], rotation }: Plot, sculpture: SculptureId | null): { position: Vec3; rotation: number } {
  const { side, slide } = entryOf(sculpture)
  const along = -slide * PLOT_SCALE
  return { position: [x + Math.cos(rotation) * along, 0, z - Math.sin(rotation) * along], rotation: rotation - side * DEGREE }
}

/** Its terrace begins at this z, across open water from the board, with steps down to the causeway that passes behind the board. */
export const HOUSE_POSITION: Vec3 = [-0.5, 0, -9.2]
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

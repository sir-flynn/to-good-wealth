import { Matrix4, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import { Sculptor } from '../../sculpt/Sculptor'

export const slate = finish('#81718a', 0.75)
export const tile = finish('#a8685a', 0.8)
export const shutter = finish('#4f5f59', 0.7)
const cream = finish('#dccabf', 0.75)
const litPane = finish('#d9a878', 0.4, { glow: 1.7 })
const doorway = finish('#4b3440', 0.7, { glow: 0.9 })

export const STOREY = 0.132

export interface HouseSpec {
  width: number
  depth: number
  floors: number
  bays: number
  wall: Finish
  roof?: Finish
  /** The colour of the blind over the shop or cafe on the quay. */
  awning?: Finish
  balcony?: boolean
  /** Windows in the right hand side wall as well, for the last house in a row. */
  flank?: boolean
  /** Its back is at the edge of the model, in plain view. */
  edge?: boolean
}

/** A low hipped roof with broad eaves. */
function hippedRoof(s: Sculptor, width: number, depth: number, y: number, rise: number, cover: Finish): void {
  const [x, z, over] = [width / 2, depth, 0.022]
  box(s, [-x - over, x + over], [y, y + 0.012], [-z - over, over], cream)
  const corners = [[-x - over, over], [x + over, over], [x + over, -z - over], [-x - over, -z - over]].map(([cx, cz]) => new Vector3(cx, y + 0.012, cz))
  const inset = Math.min(width, depth) / 2 + over
  const alongX = width >= depth
  const ridge = alongX
    ? [new Vector3(-x - over + inset, y + rise, -z / 2), new Vector3(x + over - inset, y + rise, -z / 2)]
    : [new Vector3(0, y + rise, over - inset), new Vector3(0, y + rise, -z - over + inset)]
  const slope = (...points: Vector3[]) => {
    const normal = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize()
    const ids = points.map((point) => s.vertex(point, normal, cover))
    if (ids.length === 4) s.quad(ids[0], ids[1], ids[2], ids[3])
    else s.triangle(ids[0], ids[1], ids[2])
  }
  const [a, b, c, d] = corners
  const [e, f] = ridge
  if (alongX) {
    slope(a, b, f, e)
    slope(b, c, f)
    slope(c, d, e, f)
    slope(d, a, e)
  } else {
    slope(a, b, e)
    slope(b, c, f, e)
    slope(c, d, f)
    slope(d, a, e, f)
  }
}

/** A flat panel lying on the front of a wall, facing +z. */
function panel(s: Sculptor, x: Span, y: Span, z: number, material: Finish): void {
  const facing = new Vector3(0, 0, 1)
  const [a, b, c, d] = [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]].map(([px, py]) => s.vertex(new Vector3(px, py, z), facing, material))
  s.quad(a, b, c, d)
}

/** One tall window: a pane between open shutters when the room is lit, a pair of closed shutters when it is not. */
function windowAt(s: Sculptor, x: number, y: number, lit: boolean, raised: boolean): void {
  const [half, height] = [0.017, 0.07]
  if (raised) panel(s, [x - half - 0.007, x + half + 0.007], [y - 0.009, y + height + 0.009], 0.003, cream)
  if (!lit) {
    if (raised) box(s, [x - half, x + half], [y, y + height], [0, 0.008], shutter)
    else panel(s, [x - half, x + half], [y, y + height], 0.003, shutter)
    return
  }
  if (!raised) panel(s, [x - half - 0.017, x + half + 0.017], [y, y + height], 0.003, shutter)
  panel(s, [x - half, x + half], [y, y + height], 0.005, litPane)
  if (!raised) return
  for (const side of [-1, 1]) {
    const edge = x + side * (half + 0.009)
    box(s, [edge - 0.008, edge + 0.008], [y - 0.002, y + height + 0.002], [0, 0.009], shutter)
  }
}

/** Rows of windows across a plain back or side wall, with no stonework round them. */
function plainWall(target: Sculptor, place: Matrix4, width: number, floors: number, bays: number, random: Random): void {
  const s = new Sculptor()
  for (let floor = 1; floor < floors; floor++) {
    for (let bay = 0; bay < bays; bay++) windowAt(s, ((bay + 0.5) / bays - 0.5) * width, floor * STOREY + 0.034, random() < 0.4, false)
  }
  target.append(s, place)
}

/** A tall painted house on the quay. Its front stands on z = 0 and faces +z, its foot is at y = 0. */
export function house(target: Sculptor, place: Matrix4, spec: HouseSpec, detail: Detail, random: Random): void {
  const { width, depth, floors, bays, wall, roof = slate, awning, balcony = false, flank = false, edge = false } = spec
  const high = detail === 'high'
  const s = new Sculptor()
  const half = width / 2
  const top = floors * STOREY + 0.02
  box(s, [-half, half], [0, top], [-depth, 0], wall)
  // the painted stonework: corner blocks and a line at each floor
  for (const side of high ? [-1, 1] : []) box(s, [side * half - 0.008, side * half + 0.008], [0, top], [-0.01, 0.004], cream)
  for (let floor = 1; floor < floors; floor += high ? 1 : 4) box(s, [-half, half], [floor * STOREY, floor * STOREY + 0.008], [-0.01, 0.005], cream)
  for (let floor = 0; floor < floors; floor++) {
    for (let bay = 0; bay < bays; bay++) {
      const x = -half + ((bay + 0.5) * width) / bays
      if (floor > 0) windowAt(s, x, floor * STOREY + 0.034, random() < 0.55, high)
      else panel(s, [x - 0.024, x + 0.024], [0, 0.095], 0.004, bay % 2 ? doorway : P.warmWall)
    }
  }
  if (high || edge) plainWall(s, new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -depth), width, floors, bays, random)
  if (flank) plainWall(s, new Matrix4().makeRotationY(Math.PI / 2).setPosition(half, 0, -depth / 2), depth, floors, 3, random)
  if (balcony) {
    const y = STOREY * 2
    box(s, [-half * 0.7, half * 0.7], [y, y + 0.007], [0, 0.04], cream)
    box(s, [-half * 0.7, half * 0.7], [y + 0.04, y + 0.045], [0.036, 0.04], P.bronze)
    const bars = high ? 9 : 4
    for (let i = 0; i <= bars; i++) {
      const x = -half * 0.7 + (i * half * 1.4) / bars
      box(s, [x - 0.0015, x + 0.0015], [y, y + 0.042], [0.036, 0.039], P.bronze)
    }
  }
  if (awning) {
    const tilt = new Matrix4().makeRotationX(0.42).setPosition(0, STOREY - 0.012, 0)
    box(s, [-half * 0.92, half * 0.92], [-0.003, 0.003], [0, 0.11], awning, { matrix: tilt })
    box(s, [-half * 0.92, half * 0.92], [-0.022, 0.003], [0.106, 0.11], awning, { matrix: tilt })
  }
  hippedRoof(s, width, depth, top, 0.055 + Math.min(width, depth) * 0.12, roof)
  if (high) {
    const x = half * 0.5
    box(s, [x - 0.014, x + 0.014], [top, top + 0.1], [-depth * 0.7, -depth * 0.7 + 0.03], cream)
    limb(s, new Vector3(x, top + 0.1, -depth * 0.7 + 0.015), new Vector3(x, top + 0.115, -depth * 0.7 + 0.015), 0.018, 0.006, 4, roof)
  }
  target.append(s, place)
}

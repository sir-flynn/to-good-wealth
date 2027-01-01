import { Vector3 } from 'three'
import { half, LENGTH, QUARTER, raked, sheer, WINDOW } from '../../world/places/built/aqualot/lines'
import type { Finish } from '../sculpt/finish'
import { finish } from '../sculpt/finish'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { glowOf, panes } from './yachtRooms'
import { type Fine, pane } from './yachtSkin'

// Her side from the keel to the edge of her deck. Her lines are in lines.ts, which the yacht at the real place is built from too.

export { halfBeam, LENGTH } from '../../world/places/built/aqualot/lines'
/** The length of Aqualot at sea, in the units of the scene before the board scales her. */
export const HULL = 11.6

const bootStripe = finish('#2a1a3a', 0.5)
const shadowLine = finish('#8d7f95', 0.5)

/** A spot on her side, `out` from it, and the way she faces there. */
export const onSide = (x: number, y: number, side: number, out = 0) => new Vector3(raked(x, y), y, side * (half(x, y) + out))
const facingAt = (x: number, y: number, side: number) => {
  const along = onSide(Math.min(LENGTH, x + 0.6), y, side).sub(onSide(Math.max(0, x - 0.6), y, side))
  const up = onSide(x, y + 0.3, side).sub(onSide(x, y - 0.3, side))
  return along.cross(up).multiplyScalar(side).normalize()
}

type Edge = (x: number) => number

/** A strip of her side between two heights, each told for a station. */
export function strake(s: Sculptor, xs: readonly number[], low: Edge, high: Edge, rows: number, skin: Finish, out = 0): void {
  for (const side of [-1, 1]) {
    const grid = xs.map((x) => Array.from({ length: rows + 1 }, (_, j) => {
      const y = low(x) + (high(x) - low(x)) * j / rows
      return s.vertex(onSide(x, y, side, out), facingAt(x, y, side), skin)
    }))
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
      if (side > 0) s.quad(a, b, c, d)
      else s.quad(d, c, b, a)
    }
  }
}

/** Stations from aft forward, closer together at both ends. */
export const stations = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => from + (to - from) * (0.5 * (i / count) + 0.5 * (0.5 - 0.5 * Math.cos(Math.PI * i / count))))

/** The hard line along her side, above which she stands a little proud: it throws a fine shadow the whole way along. */
const knuckle: Edge = (x) => sheer(x) - 1.35 - 1.1 * Math.max(0, Math.min(1, (x - 84) / 22))
/** The long strip of windows of the cabins, which narrows to a point at either end. */
const CABINS = { from: 40, to: 87, middle: 6.55, high: 1.15 }

function cabins(s: Sculptor, fine: Fine): void {
  const { from, to, middle, high } = CABINS
  const count = fine === 'high' ? 23 : fine === 'low' ? 15 : 11
  const gap = fine === 'high' ? 0.16 : fine === 'low' ? 0.24 : 0
  const ends = (x: number) => Math.min(1, (x - from) / 9) ** 0.6 * Math.min(1, (to - x) / 5) ** 0.6
  for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
    const [x0, x1] = [from + (to - from) * i / count + gap / 2, from + (to - from) * (i + 1) / count - gap / 2]
    const at = (x: number, up: number) => onSide(x, middle + up * high * ends(Math.min(to, Math.max(from, x))) * 0.99, side, 0.05).toArray()
    const four = [at(x0, -1), at(x1, -1), at(x1, 1), at(x0, 1)]
    pane(s, side > 0 ? four : [four[1], four[0], four[3], four[2]], panes, glowOf(i >> 1, side * 7, 0.5))
  }
}

/** A row of small round windows, low in her side. */
function portholes(s: Sculptor): void {
  for (const side of [-1, 1]) for (let i = 0; i < 15; i++) {
    const x = 33 + i * 3.7
    const spot = (a: number, size: number, out: number) => {
      const [c, t] = [Math.cos(a), Math.sin(a)]
      return onSide(x + Math.sign(c) * Math.abs(c) ** 0.6 * size, 3.1 + Math.sign(t) * Math.abs(t) ** 0.6 * size * 0.5, side, out)
    }
    const normal = facingAt(x, 3.1, side)
    const [low, high] = glowOf(i, side * 3, 0.55)
    const middle = s.vertex(onSide(x, 3.1, side, 0.06), normal, panes, (low + high) / 2)
    const ring = Array.from({ length: 8 }, (_, n) => s.vertex(spot((n + 0.5) * Math.PI / 4, 0.62, 0.05), normal, panes, (low + high) / 2))
    ring.forEach((a, n) => { const b = ring[(n + 1) % 8]; if (side > 0) s.triangle(middle, a, b); else s.triangle(middle, b, a) })
  }
}

export function yachtHull(s: Sculptor, fine: Fine): void {
  const high = fine === 'high'
  const xs = stations(QUARTER, LENGTH, high ? 48 : fine === 'low' ? 28 : 20)
  strake(s, xs, () => -1.2, () => 0.5, 1, bootStripe)
  strake(s, xs, () => 0.5, (x) => Math.max(0.8, knuckle(x)), high ? 6 : 3, P.hullWhite)
  strake(s, xs, (x) => Math.max(0.8, knuckle(x)), sheer, high ? 2 : 1, P.hullWhite, high ? 0.08 : 0)
  if (fine !== 'far') strake(s, stations(26, 108, high ? 36 : 18), (x) => knuckle(x) - 0.07, (x) => knuckle(x) + 0.09, 1, shadowLine, 0.1)
  // the edge of her side and its inner face, as far as somebody can look down on it
  const THICK = 0.36
  const open = stations(QUARTER, WINDOW, high ? 34 : 16)
  for (const side of [-1, 1]) for (let i = 0; i + 1 < open.length; i++) {
    const at = (x: number, out: number, down: number) => onSide(x, sheer(x), side, out).setY(sheer(x) - down).toArray()
    const [x0, x1] = [open[i], open[i + 1]]
    const top = [at(x0, 0.08, 0), at(x1, 0.08, 0), at(x1, -THICK, 0), at(x0, -THICK, 0)]
    const deep = (x: number) => (x < 24 ? sheer(x) - 1 : 1.5)
    const inner = [at(x1, -THICK, deep(x1)), at(x0, -THICK, deep(x0)), at(x0, -THICK, 0), at(x1, -THICK, 0)]
    for (const [four, skin] of [[top, x0 < 42 ? P.teak : P.hullWhite], [inner, P.hullWhite]] as const) pane(s, side > 0 ? four : [four[1], four[0], four[3], four[2]], skin)
  }
  cabins(s, fine)
  if (!high) return
  portholes(s)
  // a pocket for the anchor, and two doors for her boats, which show only as joints
  strake(s, [99.6, 100.5, 101.4], () => 4.1, () => 5.3, 1, shadowLine, 0.05)
  strake(s, [99.8, 100.5, 101.2], () => 4.25, () => 5.15, 1, bootStripe, 0.07)
  for (const [from, to] of [[22, 29.5], [66, 75]]) {
    for (const y of [1, 2.35]) strake(s, stations(from, to, 3), () => y, () => y + 0.07, 1, shadowLine, 0.04)
    for (const x of [from, to]) strake(s, [x, x + 0.09], () => 1, () => 2.42, 1, shadowLine, 0.04)
  }
}

import type { Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import type { Work } from '../kind'
import { CEILING, finely, HALL, ROOF, SLICE } from './measures'
import { type At, Solid } from './Solid'

// The slice that floats over the glass. Its seven sides are folded in long flat triangles between three lines: its foot, which is drawn in and
// climbs and falls, its widest line, and the edge of the roof.

/** One line round it: at each corner, and at a fold somewhere along each side. How far in, how high, and how far over the middle of the window band. */
interface Line { at: readonly number[]; fold: readonly number[]; height: readonly number[]; folded: readonly number[]; band: readonly number[]; bandFolded: readonly number[]; inward: readonly number[]; inwardFolded: readonly number[] }
const PALE = '#c4c8c7'
const LINES: readonly Line[] = [
  {
    at: [], fold: [0.34, 0.6, 0.42, 0.55, 0.3, 0.62, 0.5], height: [14.3, 12.7, 14.6, 12.9, 14.1, 12.6, 14.4], folded: [13, 14.5, 13.1, 14, 12.8, 14.4, 13], band: [-2.5, -4.9, -2.2, -4.6, -2.6, -4.8, -2.4], bandFolded: [-4.4, -2.3, -4.3, -2.9, -4.7, -2.4, -4.2],
    inward: [3.2, 1.7, 3.6, 2, 3.1, 1.8, 3.3], inwardFolded: [1.9, 3.4, 2.2, 3, 1.9, 3.5, 2.1],
  },
  {
    at: [], fold: [0.66, 0.3, 0.68, 0.35, 0.62, 0.36, 0.5], height: [16.9, 15.2, 17.3, 15.5, 16.8, 15.1, 17], folded: [15.6, 17.1, 15.7, 16.9, 15.4, 17, 15.6], band: [0.4, -2.1, 0.7, -1.7, 0.3, -2, 0.5], bandFolded: [-1.5, 0.6, -1.4, 0.4, -1.8, 0.5, -1.5],
    inward: [0, 0, 0, 0, 0, 0, 0], inwardFolded: [0.5, 0.2, 0.4, 0.2, 0.4, 0.2, 0.3],
  },
  {
    at: [], fold: [0.4, 0.62, 0.5, 0.6, 0.4, 0.6, 0.5], height: [20, 20, 20, 20, 20, 20, 20], folded: [20, 20, 20, 20, 20, 20, 20], band: [3.4, 2.2, 3.6, 2.3, 3.3, 2.2, 3.4], bandFolded: [2.4, 3.5, 2.5, 3.2, 2.3, 3.4, 2.4],
    inward: [1.5, 2.9, 1.3, 2.7, 1.6, 2.8, 1.5], inwardFolded: [2.4, 2.3, 2.1, 2.2, 2.3, 2.3, 2.1],
  },
]
interface Knot { t: number; at: At; metres: [number, number] }

/** A point on a side, moved inwards from the widest outline. */
function inwardOf(side: number, t: number, by: number): Spot {
  const ring = offset(SLICE, -by)
  const [a, b] = [ring[side], ring[(side + 1) % 7]]
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}
/** The three points of a line along one side. */
function knots({ fold, height, folded, band, bandFolded, inward, inwardFolded }: Line, side: number, run: number, long: number): Knot[] {
  const next = (side + 1) % 7
  const put = (t: number, [u, v]: Spot, y: number, b: number): Knot => ({ t, at: [u, y, v], metres: [run + long * t, b] })
  return [put(0, offset(SLICE, -inward[side])[side], height[side], band[side]), put(fold[side], inwardOf(side, fold[side], inwardFolded[side]), folded[side], bandFolded[side]), put(1, offset(SLICE, -inward[next])[next], height[next], band[next])]
}
const footOf = (): At[] => SLICE.flatMap((_, side) => knots(LINES[0], side, 0, 1).slice(0, 2).map(({ at }) => at))
/** The edge of the roof. */
export const BROW: Spot[] = SLICE.flatMap((_, side) => knots(LINES[2], side, 0, 1).slice(0, 2).map(({ at }): Spot => [at[0], at[2]]))

export function slice({ to, k, detail }: Work) {
  const whole = finely(detail)
  const s = new Solid()
  let run = 0
  SLICE.forEach(([u, v], side) => {
    const [p, q] = SLICE[(side + 1) % 7]
    const long = Math.hypot(p - u, q - v)
    const [foot, waist, brow] = LINES.map((line) => knots(line, side, run, long))
    run += long
    for (const [low, high] of [[foot, waist], [waist, brow]]) for (let i = 0, j = 0; i < 2 || j < 2;) {
      // the next triangle stands on whichever line is behind
      const up = i === 2 || j < 2 && high[j + 1].t <= low[i + 1].t
      const three = up ? [low[i], high[j], high[j + 1]] : [low[i], high[j], low[i + 1]]
      const order = up ? [three[2], three[0], three[1]] : [three[2], three[0], three[1]]
      s.sheet('slice', order.map(({ at }) => at), order.map(({ metres }) => metres), PALE)
      if (up) j++
      else i++
    }
  })
  // its underside, from the foot in to the head of the glass
  const foot = footOf()
  const inner = HALL.flatMap(([u, v], i): At[] => {
    const [p, q] = HALL[(i + 1) % 7]
    const t = LINES[0].fold[i]
    return [[u, CEILING - 0.1, v], [u + (p - u) * t, CEILING - 0.1, v + (q - v) * t]]
  })
  foot.forEach((a, i) => {
    const j = (i + 1) % foot.length
    const flat = ([u, , v]: At): [number, number] => [u, v]
    s.sheet('belly', [a, foot[j], inner[j]], [a, foot[j], inner[j]].map(flat), '#8f9391')
    s.sheet('belly', [a, inner[j], inner[i]], [a, inner[j], inner[i]].map(flat), '#8f9391')
  })
  s.raise(to, 'own slice')

  // the roof: gravel within a low rim, three long rooflights and rows of solar panels
  k.group = 'own roof'
  k.sweep('steel', BROW, [[-0.5, ROOF - 0.3], [-0.5, ROOF + 0.02], [0, ROOF]].reverse() as [number, number][], '#b6bab9')
  k.cap('lead', offset(BROW, -0.5), ROOF - 0.3, '#8f908c')
  const top = new Solid()
  const lights = [-26, 2, 30]
  for (const v of lights) {
    top.box('painted', [-31, ROOF - 0.4, v - 2], [31, ROOF + 0.6, v + 2], '#d6d7d2', 'b')
    top.sheet('shining', [[-30.6, ROOF + 0.64, v + 1.6], [30.6, ROOF + 0.64, v + 1.6], [30.6, ROOF + 0.64, v - 1.6], [-30.6, ROOF + 0.64, v - 1.6]], [[0, 0], [1, 0], [1, 1], [0, 1]], '#8f8f84')
  }
  for (const v of [-39, -35.5, -20, -16.5, -13, -7, 9, 12.5, 16, 19.5, 37, 40.5]) for (let i = 0; i < 5; i++) {
    const u = -31 + i * 12.6
    if (v > 36 && i === 0 || v < -34 && i === 5) continue
    const [y0, y1] = [ROOF - 0.05, ROOF + 0.3]
    top.face('lacquer', [[u, y0, v + 1], [u + 12, y0, v + 1], [u + 12, y1, v - 0.9], [u, y1, v - 0.9]], '#141d33')
    top.face('steel', [[u + 12, y0, v + 1], [u, y0, v + 1], [u, y1, v - 0.9], [u + 12, y1, v - 0.9]], '#23283a')
    if (whole) for (const at of [u, u + 12]) top.face('painted', at === u ? [[at, y0 - 0.2, v - 0.9], [at, y0 - 0.2, v + 1], [at, y1, v - 0.9]] : [[at, y0 - 0.2, v + 1], [at, y0 - 0.2, v - 0.9], [at, y1, v - 0.9]], '#9a9d9c')
  }
  top.raise(to, 'own roof things')
}

import type { Point } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { add, type Clay, cross, KIND, less, rough, unit } from './clay'
import { tail } from './guest'

// The armchairs of the box: leather over foam, sewn with piping, on sides of dark timber. They look north, and their middle is on the floor.

type Side = 'top' | 'bottom' | 'left' | 'right' | 'front' | 'back'
const SIDES: Record<Side, readonly [out: Point, along: Point, up: Point]> = {
  top: [[0, 1, 0], [1, 0, 0], [0, 0, -1]], bottom: [[0, -1, 0], [1, 0, 0], [0, 0, 1]], left: [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], right: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  front: [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], back: [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
}
interface Pad {
  /** Half its size either way, and the radius of its edges. */
  half: Point; round: number; colour: string; kind?: number
  /** Into how many strips the flat of each side is cut. */
  cut: number
  /** Where it goes once it is made about nought. */
  put(p: Point): Point
  /** How far the cover swells out of each side. */
  swell?: number
  leave?: readonly Side[]
  shade?(p: Point): number
}

/** A cushion: a box with round edges whose sides swell. Its `spot` tells the finish how far the nearest edge is, and where along the seam one is. */
export function pad(clay: Clay, { half, round, colour, kind = KIND.leather, cut, put, swell = 0, leave = [], shade = () => 1 }: Pad) {
  const size = (axis: Point, of: Point) => Math.abs(axis[0] * of[0] + axis[1] * of[1] + axis[2] * of[2])
  for (const [name, [out, along, up]] of Object.entries(SIDES) as [Side, (typeof SIDES)[Side]][]) {
    if (leave.includes(name)) continue
    const [a, b, c] = [size(along, half), size(up, half), size(out, half)]
    const at = (s: number, t: number): Point => {
      const p = add(add([out[0] * c, out[1] * c, out[2] * c], along, s), up, t)
      const q = p.map((value, i) => Math.sign(value) * Math.min(Math.abs(value), half[i] - round)) as unknown as Point
      const bulge = swell * Math.max(0, 1 - (s / a) ** 4) * Math.max(0, 1 - (t / b) ** 4)
      const crumple = swell ? 0.3 * swell * (rough(p[0] * 13 + 9, p[1] * 13, p[2] * 13) - 0.5) * smooth(0, 0.05, Math.min(a - Math.abs(s), b - Math.abs(t))) : 0
      return put(add(add(q, unit(less(p, q)), round), out, bulge + crumple))
    }
    const line = (h: number) => (cut ? [-h, ...(cut > 2 ? [-h + round * 0.45] : []), ...Array.from({ length: cut + 1 }, (_, i) => (h - round) * (i / cut * 2 - 1)), ...(cut > 2 ? [h - round * 0.45] : []), h] : [-h, h])
    const [xs, ys] = [line(a), line(b)]
    const rows = ys.map((t) => xs.map((s) => {
      const e = 0.002
      const normal = unit(cross(less(at(s + e, t), at(s - e, t)), less(at(s, t + e), at(s, t - e))))
      const p = at(s, t)
      const [m, n] = [a - Math.abs(s), b - Math.abs(t)]
      return { p, normal, spot: [Math.min(m, n), m < n ? t : s, 0] as Point }
    }))
    clay.sheet(rows, colour, kind, shade)
  }
}

const [TIMBER, LEATHER, SEAT, BRASS] = ['#2d1c13', '#3d2a40', '#483249', '#8a6a3c']

/** One of the twelve. `cut` is how finely: 5 at the best, 1 at the least. */
export function armchair(clay: Clay, cut: number) {
  const few = cut && Math.max(1, Math.round(cut / 2))
  cut ||= 1
  const lean = (p: Point, foot: number): Point => [p[0], p[1], p[2] + Math.max(0, p[1] - foot) * 0.17]
  const within = (low: number, high: number) => (p: Point) => 0.45 + 0.55 * smooth(low, high, p[1])
  pad(clay, { half: [0.35, 0.085, 0.32], round: 0.045, colour: SEAT, cut, swell: 0.03, leave: ['bottom', 'back', 'left', 'right'], put: ([x, y, z]) => [x, y + 0.375 - z * 0.05, z - 0.045], shade: (p) => 0.5 + 0.5 * smooth(0.3, 0.15, p[2]) * smooth(0.26, 0.36, p[1]) })
  // the back in two: a cushion to lean on, and the shell that carries it
  pad(clay, { half: [0.33, 0.27, 0.07], round: 0.045, colour: SEAT, cut, swell: 0.026, leave: ['bottom', 'back'], put: ([x, y, z]) => lean([x, y + 0.71, z + 0.2], 0.4), shade: within(0.42, 0.62) })
  pad(clay, { half: [0.37, 0.4, 0.045], round: 0.036, colour: LEATHER, cut, swell: 0.008, leave: ['bottom', 'front'], put: ([x, y, z]) => lean([x * (1 - 0.05 * smooth(0.1, 0.4, y)), y + 0.58, z + 0.285], 0.4), shade: within(0.1, 0.5) })
  // the headrest turns in at its ends
  pad(clay, { half: [0.26, 0.095, 0.062], round: 0.05, colour: SEAT, cut, swell: 0.012, leave: few ? [] : ['bottom', 'left', 'right'], put: ([x, y, z]) => lean([x, y + 1.055 - 0.25 * x * x, z + 0.215 - 0.95 * x * x], 0.4) })
  for (const side of [-1, 1]) {
    pad(clay, { half: [0.062, 0.265, 0.325], round: 0.012, colour: TIMBER, kind: KIND.gloss, cut: few, leave: ['top', 'bottom'], put: ([x, y, z]) => [x + side * 0.425, y + 0.285, z - 0.01], shade: within(0, 0.35) })
    pad(clay, { half: [0.075, 0.042, 0.315], round: 0.036, colour: LEATHER, cut: few, swell: 0.01, leave: ['bottom'], put: ([x, y, z]) => [x + side * 0.425, y + 0.592 - z * 0.03, z - 0.025] })
  }
  pad(clay, { half: [0.36, 0.13, 0.28], round: 0.01, colour: TIMBER, kind: KIND.gloss, cut: 0, leave: ['top', 'bottom', 'left', 'right'], put: ([x, y, z]) => [x, y + 0.16, z], shade: () => 0.6 })
  if (cut < 2) return
  // a ring for a cup in the end of one arm, and a small plate on the back with nothing on it
  const n = cut > 3 ? 14 : 8
  const ring = (r: number, y: number) => Array.from({ length: n + 1 }, (_, i): Point => { const t = i / n * Math.PI * 2; return [0.425 + Math.cos(t) * r, 0.645 + y, -0.235 - Math.sin(t) * r] })
  clay.cloth([ring(0.051, -0.006), ring(0.049, 0.006), ring(0.041, 0.006), ring(0.039, -0.02)], BRASS, KIND.gloss, () => [0, 0, 0])
  clay.cloth([ring(0.0395, -0.004), ring(0.001, -0.004)], '#0c0908', KIND.plain, () => [0, 0, 0])
  pad(clay, { half: [0.045, 0.02, 0.004], round: 0.003, colour: BRASS, kind: KIND.gloss, cut: 0, leave: ['front', 'bottom'], put: ([x, y, z]) => lean([x, y + 0.86, z + 0.34], 0.4) })
}

/** A scarf that somebody has left over the back of a chair: flat, in folds, with one end lower than the other. */
export function leftScarf(clay: Clay, by: number, aside: number) {
  const [front, back] = [0.34, 0.52]
  const long = front + back
  tail(clay, (s, t) => {
    const at = s * long - front // over the crest at nought
    const w = (t - 0.5) * (0.17 + 0.03 * Math.sin(s * 9)) + aside + 0.035 * Math.sin(at * 5)
    const fold = 0.009 * Math.sin(t * 11 + at * 7) * smooth(0, 0.12, Math.abs(at)) + 0.004
    const bow = Math.PI * 0.045
    if (Math.abs(at) < bow) { const a = at / 0.09 * 2; return [w, 0.99 + Math.cos(a) * 0.05 + 0.006, 0.382 + Math.sin(a) * 0.058] }
    const down = Math.abs(at) - bow
    return at > 0 ? [w, 0.99 - down, 0.444 - down * 0.17 * smooth(0, 0.1, down) + fold] : [w, 0.99 - down, 0.319 - down * 0.2 - fold]
  }, long, false, by, [0, 1])
}

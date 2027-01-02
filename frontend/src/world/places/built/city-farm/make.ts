import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'

// Timber, rails and flat shapes, which the kit has none of.

const length = (a: Point) => Math.hypot(...a)
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Point): Point => {
  const l = length(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const own = chance(77)

/** A squared timber from one point to another, so wide and so high, its grain along it. `skip` leaves out its ends. */
export function beam(k: Kit, finish: string, a: Point, b: Point, wide: number, high: number, colour: string, skip = '') {
  const way: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = length(way)
  const d = unit(way)
  const s = unit(cross(d, Math.abs(d[1]) > 0.97 ? [0, 0, 1] : [0, 1, 0]))
  const t = cross(s, d)
  const [w, h] = [wide / 2, high / 2]
  const at = (end: number, side: number, up: number): Point => [0, 1, 2].map((i) => (end ? b[i] : a[i]) + s[i] * side * w + t[i] * up * h) as unknown as Point
  const from = own() * 40
  const face = (c: [number, number, number][], x: number, y: number) => k.quad(finish, at(...c[0]), at(...c[1]), at(...c[2]), at(...c[3]), colour, [[from, from], [from + x, from], [from + x, from + y], [from, from + y]])
  face([[0, 1, -1], [1, 1, -1], [1, 1, 1], [0, 1, 1]], long, high)
  face([[1, -1, -1], [0, -1, -1], [0, -1, 1], [1, -1, 1]], long, high)
  face([[0, 1, 1], [1, 1, 1], [1, -1, 1], [0, -1, 1]], long, wide)
  face([[0, -1, -1], [1, -1, -1], [1, 1, -1], [0, 1, -1]], long, wide)
  if (skip.includes('e')) return
  face([[1, 1, -1], [1, -1, -1], [1, -1, 1], [1, 1, 1]], wide, high)
  face([[0, -1, -1], [0, 1, -1], [0, 1, 1], [0, -1, 1]], wide, high)
}

/** A flat oval, or a part of one, on an upright face: `at` gives a point of the face from metres across and up. */
export function disc(k: Kit, finish: string, at: (x: number, y: number) => Point, [x, y]: Spot, [wide, high]: Spot, colour: string, { sides = 14, turn = 0, from = 0, to = 1 } = {}) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const spot = (i: number) => {
    const a = (from + (to - from) * i / sides) * Math.PI * 2
    const [p, q] = [Math.cos(a) * wide, Math.sin(a) * high]
    return at(x + p * c - q * s, y + p * s + q * c)
  }
  for (let i = 0; i < sides; i++) k.tri(finish, at(x, y), spot(i), spot(i + 1), colour)
}

interface Fence { high?: number; rails?: number; every?: number; colour?: string; /** Lengths along it, in metres, that stay open. */ gaps?: readonly (readonly [number, number])[]; thick?: number }

/** Post and rail along a line, each post and rail a little out of true. */
export function railed(k: Kit, line: readonly Spot[], ground: (u: number, v: number) => number, { high = 1.25, rails = 3, every = 2.2, colour = '#8d7355', gaps = [], thick = 0.09 }: Fence = {}) {
  let run = 0
  const closed = (s: number) => !gaps.some(([a, b]) => s > a - 0.01 && s < b + 0.01)
  for (let i = 0; i + 1 < line.length; i++) {
    const [[u0, v0], [u1, v1]] = [line[i], line[i + 1]]
    const long = Math.hypot(u1 - u0, v1 - v0)
    const n = Math.max(1, Math.round(long / every))
    const spot = (j: number): Spot => [u0 + (u1 - u0) * j / n, v0 + (v1 - v0) * j / n]
    for (let j = 0; j <= n; j++) {
      const [u, v] = spot(j)
      const s = run + long * j / n
      if (j === n && i + 2 < line.length) continue
      if (!closed(s) && !gaps.some(([a, b]) => Math.abs(s - a) < every / 2 || Math.abs(s - b) < every / 2)) continue
      const y = ground(u, v)
      beam(k, 'wood', [u, y - 0.3, v], [u + (own() - 0.5) * 0.06, y + high + 0.08 + own() * 0.06, v + (own() - 0.5) * 0.06], thick * 1.25, thick * 1.25, colour)
    }
    for (let j = 0; j < n; j++) {
      if (!closed(run + long * (j + 0.5) / n)) continue
      const [[a, b], [c, d]] = [spot(j), spot(j + 1)]
      for (let r = 0; r < rails; r++) {
        const y = high * (r + 0.9) / rails
        beam(k, 'wood', [a, ground(a, b) + y + (own() - 0.5) * 0.05, b], [c, ground(c, d) + y + (own() - 0.5) * 0.05, d], thick * 0.5, thick * 1.15, colour, 'e')
      }
    }
    run += long
  }
}

/** A frame to build in: metres to the right and away from a spot, turned so many degrees anticlockwise from above. */
export function framed([u, v]: Spot, degrees: number) {
  const [c, s] = [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)]
  return (x: number, z: number): Spot => [u + x * c + z * s, v - x * s + z * c]
}

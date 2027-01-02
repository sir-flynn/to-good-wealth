import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { Faces } from '../../kit/building/Faces'
import type { Placing, Stand } from '../../kit/parts'
import { filled } from '../../plain/Mass'
import type { Work } from '../kind'

// Bars, limbs, boards and cut slabs that lie any way they like.

export const mixed = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Point): Point => {
  const long = Math.hypot(...a) || 1
  return [a[0] / long, a[1] / long, a[2] / long]
}
/** Two ways square to a line and to each other, the first of them level where it can be. */
function square(a: Point, b: Point): [Point, Point] {
  const way = unit(minus(b, a))
  const side = Math.abs(way[1]) > 0.999 ? [1, 0, 0] as const : unit(cross([0, 1, 0], way))
  return [side, unit(cross(way, side))]
}

/** Something that stands at a spot and is turned: its own x, y, z to those of the place. Its front is where z grows. */
export const placed = ([u, v]: Spot, y: number, turn: number) => (x: number, up: number, z: number): Point => [u + x * Math.cos(turn) + z * Math.sin(turn), y + up, v - x * Math.sin(turn) + z * Math.cos(turn)]
export type Put = ReturnType<typeof placed>
export const here: Put = (x, y, z) => [x, y, z]

/** A round limb from one point to another. `ends` closes it with a cone so blunt that it looks round. */
export function limb(k: Faces, finish: string, a: Point, b: Point, from: number, to: number, colour: string, sides = 6, ends = false) {
  const [s, t] = square(a, b)
  const way = unit(minus(b, a))
  const out = (i: number): Point => {
    const turn = i / sides * Math.PI * 2
    const [p, q] = [Math.cos(turn), Math.sin(turn)]
    return [s[0] * p + t[0] * q, s[1] * p + t[1] * q, s[2] * p + t[2] * q]
  }
  const at = (middle: Point, n: Point, r: number): Point => [middle[0] + n[0] * r, middle[1] + n[1] * r, middle[2] + n[2] * r]
  for (let i = 0; i < sides; i++) {
    const [m, n] = [out(i), out(i + 1)]
    k.quad(finish, at(a, m, from), at(a, n, from), at(b, n, to), at(b, m, to), colour, undefined, [m, n, n, m])
    if (!ends) continue
    k.tri(finish, at(b, m, to), at(b, n, to), at(b, way, to * 0.6), colour)
    k.tri(finish, at(a, n, from), at(a, m, from), at(a, way, -from * 0.6), colour)
  }
}

/** A limb along many points. */
export const tube = (k: Faces, finish: string, line: readonly Point[], radius: number, colour: string, sides = 4) => line.slice(1).forEach((b, i) => limb(k, finish, line[i], b, radius, radius, colour, sides))

/** A ball, or what is round but not as long as it is wide. */
export function ball(k: Faces, finish: string, put: Put, [x, y, z]: Point, [rx, ry, rz]: Point, colour: string, sides = 8, rows = 5, [low, high] = [-1, 1]) {
  const at = (i: number, j: number) => {
    const [a, b] = [i / sides * Math.PI * 2, (low + (high - low) * j / rows) * Math.PI / 2]
    const n: Point = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]
    const zero = put(0, 0, 0)
    return { p: put(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz), n: unit(minus(put(n[0] / rx, n[1] / ry, n[2] / rz), zero)) }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
    if (!j && low === -1) k.quad(finish, c.p, d.p, a.p, a.p, colour, undefined, [c.n, d.n, a.n, a.n])
    else k.quad(finish, a.p, b.p, c.p, d.p, colour, undefined, [a.n, b.n, c.n, d.n])
  }
}

/** A box between two corners of something that is turned. `skip` leaves out its underside. */
export function board(k: Faces, finish: string, put: Put, [x0, y0, z0]: Point, [x1, y1, z1]: Point, colour: string, skip = '') {
  const side = (...c: Point[]) => k.quad(finish, put(...c[0]), put(...c[1]), put(...c[2]), put(...c[3]), colour)
  side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
  side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
  side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
  side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
  side([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
  if (!skip.includes('b')) side([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
}

/** An upright slab along u, cut to an outline of u and y that runs anticlockwise as seen from its front, with holes through it. */
export function cut(k: Faces, finish: string, outline: readonly Spot[], holes: readonly (readonly Spot[])[], front: number, back: number, colour: string, { edge = colour, behind = colour } = {}) {
  for (const [a, b, c] of filled(outline, holes)) {
    const flip = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0
    const [p, q] = flip ? [c, b] : [b, c]
    k.tri(finish, [a[0], a[1], front], [p[0], p[1], front], [q[0], q[1], front], colour)
    k.tri(finish, [a[0], a[1], back], [q[0], q[1], back], [p[0], p[1], back], behind)
  }
  for (const [ring, hole] of [[outline, false], ...holes.map((each) => [each, true] as const)] as const) {
    const round = ring.reduce((sum, [u, y], i) => {
      const [p, q] = ring[(i + 1) % ring.length]
      return sum + u * q - p * y
    }, 0) > 0
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]
      const [p, q] = round === hole ? [b, a] : [a, b]
      k.quad(finish, [q[0], q[1], front], [p[0], p[1], front], [p[0], p[1], back], [q[0], q[1], back], edge)
    })
  }
}

/** Draws one thing and sets it down many times. */
export function many({ to }: Pick<Work, 'to'>, name: string, draw: (k: Faces) => void, stands: readonly Stand[], about: Partial<Placing> = {}) {
  if (!stands.length) return
  const k = new Faces(() => 0.5)
  draw(k)
  for (const { finish, shape } of k.raise()) to.crowd(to.shape(`${name} ${finish}`, () => shape), [...stands], { name: `${name} ${finish}`, frame: 'building', finish, casts: true, receives: true, ...about })
}

/** A colour a little lighter or darker. */
export const shaded = (hex: string, by: number) => `#${new Color(hex).multiplyScalar(by).getHexString()}`

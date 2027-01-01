import type { Faces, Point, Spot } from '../../kit/building/Faces'
import type { Wall } from '../../kit/building/Walls'

/** Four corners in order round a face, whichever way they run: it shows on the side that `towards` points to. */
export function facing(k: Faces, finish: string, [a, b, c, d]: readonly [Point, Point, Point, Point], colour: string, towards: Point, metres?: readonly [Spot, Spot, Spot, Spot]) {
  const [p, q] = [b, d].map((each): Point => [each[0] - a[0], each[1] - a[1], each[2] - a[2]])
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  if (n[0] * towards[0] + n[1] * towards[1] + n[2] * towards[2] >= 0) k.quad(finish, a, b, c, d, colour, metres)
  else k.quad(finish, b, a, d, c, colour, metres && [metres[1], metres[0], metres[3], metres[2]])
}

/** The way out of a wall. */
export const outOf = ({ facing: [u, v] }: Wall): Point => [u, 0, v]

/** A stone ball on a small moulded foot. */
export function ball(k: Faces, u: number, v: number, y: number, r: number, colour: string, sides = 12) {
  k.lathe('canvas', u, v, [[r * 1.05, y], [r * 1.05, y + r * 0.28], [r * 0.52, y + r * 0.5], [r * 0.42, y + r * 0.95]], colour, sides)
  lump(k, 'canvas', [u, y + r * 1.75, v], [r, r, r], colour, 0, sides)
}

/** Something like a ball that is longer one way than another, for what is soft: cushions, a dog. */
export function lump(k: Faces, finish: string, [u, y, v]: Point, [a, b, c]: Point, colour: string, turn = 0, sides = 10) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const rows = Math.max(4, sides >> 1)
  const at = (i: number, j: number): { p: Point; n: Point } => {
    const [s, t] = [i / sides * Math.PI * 2, (j / rows - 0.5) * Math.PI]
    const [x, h, z] = [Math.sin(s) * Math.cos(t), Math.sin(t), Math.cos(s) * Math.cos(t)]
    const way = (p: number, q: number): Spot => [p * cos + q * sin, q * cos - p * sin]
    const [[pu, pv], [nu, nv]] = [way(x * a, z * c), way(x / a, z / c)]
    const long = Math.hypot(nu, h / b, nv)
    return { p: [u + pu, y + h * b, v + pv], n: [nu / long, h / b / long, nv / long] }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
    const four = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
    // at the poles two corners are one, and the face is a triangle
    const [p, q, r, s] = four.map((each) => each.p)
    if (j === 0) k.quad(finish, s, p, q, r, colour, undefined, [four[3].n, four[0].n, four[1].n, four[2].n])
    else k.quad(finish, p, q, r, s, colour, undefined, four.map((each) => each.n))
  }
}

/** A round limb from one point to another. */
export function limb(k: Faces, finish: string, a: Point, b: Point, from: number, to: number, colour: string, sides = 6) {
  const way: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = Math.hypot(...way)
  const [x, y, z] = way.map((each) => each / long)
  const side: Point = Math.abs(y) > 0.9 ? [1, 0, 0] : [z / Math.hypot(x, z), 0, -x / Math.hypot(x, z)]
  const up: Point = [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]]
  const at = (i: number): Point => {
    const t = i / sides * Math.PI * 2
    return [0, 1, 2].map((n) => side[n] * Math.cos(t) + up[n] * Math.sin(t)) as unknown as Point
  }
  const on = (p: Point, n: Point, r: number): Point => [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r]
  for (let i = 0; i < sides; i++) {
    const [m, n] = [at(i), at(i + 1)]
    const middle: Point = [m[0] + n[0], m[1] + n[1], m[2] + n[2]]
    const corners = [on(a, m, from), on(a, n, from), on(b, n, to), on(b, m, to)] as const
    const [p, q] = [1, 3].map((c) => [0, 1, 2].map((d) => corners[c][d] - corners[0][d]))
    const out = (p[1] * q[2] - p[2] * q[1]) * middle[0] + (p[2] * q[0] - p[0] * q[2]) * middle[1] + (p[0] * q[1] - p[1] * q[0]) * middle[2]
    if (out >= 0) k.quad(finish, ...corners, colour, undefined, [m, n, n, m])
    else k.quad(finish, corners[1], corners[0], corners[3], corners[2], colour, undefined, [n, m, m, n])
  }
}

const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const crossed = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dotted = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** One smooth skin over rings of as many points each: a coat, the steel of a car. Whichever way the rings run, it faces outwards. `tone` gives the colour between ring i and the next, `metres` what the finish is told. */
export function skin(k: Faces, finish: string, rings: readonly (readonly Point[])[], tone: (i: number, j: number) => string, metres?: readonly Spot[]) {
  const n = rings[0].length
  const middles = rings.map((ring) => [0, 1, 2].map((d) => ring.reduce((sum, p) => sum + p[d], 0) / n) as unknown as Point)
  const normals = rings.map((ring, i) => ring.map((p, j): Point => {
    const along = less(rings[Math.min(rings.length - 1, i + 1)][j], rings[Math.max(0, i - 1)][j])
    const way = crossed(less(ring[(j + 1) % n], ring[(j + n - 1) % n]), along)
    const long = Math.hypot(...way) * (dotted(way, less(p, middles[i])) < 0 ? -1 : 1) || 1
    return [way[0] / long, way[1] / long, way[2] / long]
  }))
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) {
    const m = (j + 1) % n
    const corners: [Point, Point, Point, Point] = [rings[i][j], rings[i][m], rings[i + 1][m], rings[i + 1][j]]
    const ways = [normals[i][j], normals[i][m], normals[i + 1][m], normals[i + 1][j]]
    const out: Point = [0, 1, 2].map((d) => ways.reduce((sum, way) => sum + way[d], 0)) as unknown as Point
    if (dotted(crossed(less(corners[2], corners[0]), less(corners[3], corners[1])), out) >= 0) k.quad(finish, ...corners, tone(i, j), metres, ways)
    else k.quad(finish, corners[1], corners[0], corners[3], corners[2], tone(i, j), metres, [ways[1], ways[0], ways[3], ways[2]])
  }
}

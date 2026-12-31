import { K, type Ink } from './inks'
import { SPARK, ball } from './ball'
import { dice, type Dice } from './dice'
import type { Spot } from './sums'

export type Point = readonly [x: number, y: number, z: number]
type Pair = readonly [number, number]

/** The parts a building goes up in: its walls, then its roof, then what is fixed to it, then what stands about it. */
export const PARTS = ['walls', 'roof', 'fittings', 'things'] as const
export type Part = (typeof PARTS)[number]

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (a: Point) => Math.hypot(a[0], a[1], a[2])
const flat = (corners: readonly Point[]): Point => {
  const across = corners.length === 3 ? cross(minus(corners[1], corners[0]), minus(corners[2], corners[0])) : cross(minus(corners[2], corners[0]), minus(corners[3], corners[1]))
  const long = length(across) || 1
  return [across[0] / long, across[1] / long, across[2] / long]
}

/**
 * Collects what a piece of a town is made of: its shapes, what they shade, the light they throw on the ground and how the ground about
 * them is laid. Metres, with y up. One material draws all of it, so each corner says what it is made of.
 *
 * `least` is the size in metres of the smallest thing worth drawing. It is all that tells a town seen from the board from one seen
 * close to: everything asks for itself to be drawn, and what is too small for the distance leaves itself out.
 */
export class Bag {
  readonly positions: number[] = []
  readonly normals: number[] = []
  readonly colours: number[] = []
  readonly places: number[] = []
  readonly kinds: number[] = []
  readonly infos: number[] = []
  readonly indices: Record<Part, number[]> = { walls: [], roof: [], fittings: [], things: [] }
  /** What throws shade: a shape on the ground and how high it stands. */
  readonly shades: ({ edge: Spot[]; high: number } | { at: Spot; reach: number; high: number })[] = []
  readonly glows: { at: Spot; reach: number; power: number }[] = []
  readonly paints: { kind: 'lawn' | 'flags' | 'setts' | 'earth'; edge: Spot[] }[] = []

  private part: Part = 'things'
  private origin: Point = [0, 0, 0]
  private cos = 1
  private sin = 0
  private scale = 1

  constructor(readonly least = 0) {}

  /** Whether something of this size, in metres, is worth drawing. */
  shows(size: number) {
    return size * this.scale >= this.least
  }
  as(part: Part, draw: () => void) {
    const was = this.part
    this.part = part
    draw()
    this.part = was
  }
  /** Draws with x, y, z as the origin, turned by `turn` (0 looks along +z). These may be put inside one another. */
  at(x: number, y: number, z: number, turn: number, draw: () => void, scale = 1) {
    const { origin, cos, sin, scale: size } = this
    this.origin = this.place([x, y, z])
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    this.cos = cos * c - sin * s
    this.sin = sin * c + cos * s
    this.scale = size * scale
    draw()
    Object.assign(this, { origin, cos, sin, scale: size })
  }
  place([x, y, z]: Point): Point {
    const { origin, cos, sin, scale } = this
    return [origin[0] + (x * cos + z * sin) * scale, origin[1] + y * scale, origin[2] + (z * cos - x * sin) * scale]
  }
  spot(x: number, z: number): Spot {
    const [a, , b] = this.place([x, 0, z])
    return [a, b]
  }

  vertex(p: Point, n: Point, uv: Pair, { kind, rgb, info }: Ink) {
    const { cos, sin } = this
    this.positions.push(...this.place(p))
    this.normals.push(n[0] * cos + n[2] * sin, n[1], n[2] * cos - n[0] * sin)
    this.places.push(uv[0], uv[1])
    this.colours.push(rgb[0], rgb[1], rgb[2])
    this.kinds.push(kind)
    this.infos.push(info[0], info[1], info[2], info[3])
    return this.kinds.length - 1
  }
  face(...corners: number[]) {
    this.indices[this.part].push(...corners)
  }
  triangle(a: Point, b: Point, c: Point, by: Ink, uv?: readonly Pair[]) {
    const n = flat([a, b, c])
    const [ab, ac] = [minus(b, a), minus(c, a)]
    const at = uv ?? [[0, a[1]], [Math.hypot(ab[0], ab[2]), b[1]], [Math.hypot(ac[0], ac[2]), c[1]]]
    this.face(this.vertex(a, n, at[0], by), this.vertex(b, n, at[1], by), this.vertex(c, n, at[2], by))
  }
  /** Four corners, anticlockwise seen from outside. The surface runs from a to b, and up from a to d, starting at `from`. */
  quad(a: Point, b: Point, c: Point, d: Point, by: Ink, uv?: readonly Pair[] | null, from = 0) {
    const n = flat([a, b, c, d])
    const [u, v] = [length(minus(b, a)), length(minus(d, a))]
    const at = uv ?? [[0, from], [u, from], [u, from + v], [0, from + v]]
    const [i, j, k, l] = [this.vertex(a, n, at[0], by), this.vertex(b, n, at[1], by), this.vertex(c, n, at[2], by), this.vertex(d, n, at[3], by)]
    this.face(i, j, k, i, k, l)
  }
  /** `skip` names faces to leave out by letter: l r t b f k for left, right, top, bottom, front and back. */
  box([x0, x1]: Pair, [y0, y1]: Pair, [z0, z1]: Pair, by: Ink, skip = 'b', top = by) {
    const middling = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => a - b)[1]
    if (!this.shows(by.kind === K.bulb ? middling * 3 : middling)) return
    if (!skip.includes('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], by, null, y0)
    if (!skip.includes('k')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], by, null, y0)
    if (!skip.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], by, null, y0)
    if (!skip.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], by, null, y0)
    if (!skip.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top)
    if (!skip.includes('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], by)
  }
  /** Turns an outline of [radius, height] round an upright line. */
  lathe(x: number, z: number, outline: readonly Pair[], by: Ink | readonly Ink[], sides = 10, turn = 0, y = 0) {
    const widest = Math.max(...outline.map(([radius]) => radius))
    const first = Array.isArray(by) ? (by as Ink[])[0] : (by as Ink)
    if (!this.shows(widest * (first.kind === K.bulb ? 5 : 2))) return
    const n = Math.max(4, sides > 6 ? Math.min(sides, Math.round((this.least ? 2.2 / this.least : 99) * Math.sqrt(widest)) + 5) : sides)
    for (let j = 0; j < outline.length - 1; j++) {
      const [[r0, y0], [r1, y1]] = [outline[j], outline[j + 1]]
      const with_ = Array.isArray(by) ? (by as Ink[])[j] : (by as Ink)
      const slant = Math.hypot(r1 - r0, y1 - y0)
      if (slant < this.least * 0.3 && outline.length > 2) continue
      const [up, out] = [(r0 - r1) / (slant || 1), (y1 - y0) / (slant || 1)]
      const ring: [number, number][] = []
      for (let i = 0; i <= n; i++) {
        const a = turn + (i / n) * Math.PI * 2
        const [s, c] = [Math.sin(a), Math.cos(a)]
        const u = (i / n) * Math.PI * 2 * Math.max(r0, r1)
        ring.push([this.vertex([x + s * r0, y + y0, z + c * r0], [s * out, up, c * out], [u, y0], with_), this.vertex([x + s * r1, y + y1, z + c * r1], [s * out, up, c * out], [u, y0 + slant], with_)])
      }
      for (let i = 0; i < n; i++) {
        const [[a, d], [b, c]] = [ring[i], ring[i + 1]]
        if (r0 > 1e-4) this.face(a, b, c)
        if (r1 > 1e-4) this.face(a, c, d)
      }
    }
  }
  /** A straight rod between two points. */
  rod(a: Point, b: Point, thick: number, thin: number, by: Ink, sides = 4) {
    if (!this.shows(thick * 2.6)) return
    const along = minus(b, a)
    const long = length(along) || 1
    const t: Point = [along[0] / long, along[1] / long, along[2] / long]
    const side = cross(Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], t)
    const l = length(side)
    const s: Point = [side[0] / l, side[1] / l, side[2] / l]
    const w = cross(t, s)
    const ring: [number, number][] = []
    for (let i = 0; i <= sides; i++) {
      const g = (i / sides) * Math.PI * 2
      const [c, q] = [Math.cos(g), Math.sin(g)]
      const m: Point = [s[0] * c + w[0] * q, s[1] * c + w[1] * q, s[2] * c + w[2] * q]
      const u = (i / sides) * 6 * thick
      ring.push([this.vertex([a[0] + m[0] * thick, a[1] + m[1] * thick, a[2] + m[2] * thick], m, [u, 0], by), this.vertex([b[0] + m[0] * thin, b[1] + m[1] * thin, b[2] + m[2] * thin], m, [u, long], by)])
    }
    for (let i = 0; i < sides; i++) {
      const [[p, q], [r, u]] = [ring[i], ring[i + 1]]
      this.face(p, r, u, p, u, q)
    }
  }
  /**
   * A rounded lump: leaves, a rock, a cushion. `rough` makes it uneven if it is given any `luck`. It takes its own from where it stands,
   * so that leaving it out of a town seen from far away changes nothing else there.
   */
  blob([x, y, z]: Point, [rx, ry, rz]: Point, by: Ink, given?: Dice, rough = 0, fine = 1) {
    const big = Math.max(rx, ry, rz)
    if (!this.shows(big * (by.kind === K.bulb ? 8 : 2))) return
    const { points, faces } = by.kind === K.bulb && big < 0.2 ? SPARK : ball(this.least > 0.3 || big < this.least * 4 ? 0 : fine)
    const first = this.kinds.length
    const [px, py, pz] = this.place([x, y, z])
    const luck = given ? dice(Math.round(px * 991 + py * 577 + pz * 313)) : () => 0.5
    const own = by.kind === K.leaf ? { ...by, info: [luck() * 50, by.info[1], by.info[2], by.info[3]] as const } : by
    for (const q of points) {
      const k = 1 + (luck() - 0.5) * 2 * rough
      const n: Point = [q[0] / rx, q[1] / ry, q[2] / rz]
      const l = length(n)
      this.vertex([x + q[0] * rx * k, y + q[1] * ry * k, z + q[2] * rz * k], [n[0] / l, n[1] / l, n[2] / l], [q[0] * rx, q[1] * ry], own)
    }
    for (const [a, b, c] of faces) this.face(first + a, first + b, first + c)
  }

  shade(x0: number, x1: number, z0: number, z1: number, high: number) {
    const edge = [this.spot(x0, z0), this.spot(x1, z0), this.spot(x1, z1), this.spot(x0, z1)]
    this.shades.push({ edge, high: this.place([0, high, 0])[1] })
  }
  shadeRound(x: number, z: number, reach: number, high: number) {
    this.shades.push({ at: this.spot(x, z), reach: reach * this.scale, high: this.place([0, high, 0])[1] })
  }
  glow(x: number, z: number, reach: number, power = 1) {
    this.glows.push({ at: this.spot(x, z), reach: reach * this.scale, power })
  }
  paint(kind: Bag['paints'][number]['kind'], edge: readonly Spot[]) {
    this.paints.push({ kind, edge: edge.map(([x, z]) => this.spot(x, z)) })
  }

  get triangles() {
    return PARTS.reduce((sum, part) => sum + this.indices[part].length, 0) / 3
  }
}

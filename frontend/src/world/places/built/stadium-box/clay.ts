import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import { clamp } from '../../kit/noise'
import { type Shape, shapeOf, values } from '../../kit/shape'

// Soft things that no box or tube can make: a body in its coat, a hand, a head. Each is a field, which says how far any spot is from its surface
// and is less than nothing within. Clay lays a skin over it, as fine as is asked for, and knows the folds of the cloth even where the skin is coarse.

/** Metres from the surface, and less than nothing inside. */
export type Field = (x: number, y: number, z: number) => number

export const add = (a: Point, b: Point, by = 1): Point => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by]
export const less = (a: Point, b: Point) => add(a, b, -1)
export const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const unit = (a: Point): Point => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const mix = (a: Point, b: Point, t: number): Point => add(a, less(b, a), t)

/** Two things run into one another over a width of `k`. */
export const join = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)); return Math.min(a, b) - h * h / (4 * k) }
/** The first without the second. */
export const without = (a: number, b: number, k: number) => -join(-a, b, k)

/** A rod with round ends, each as thick as it likes. */
export function rod(a: Point, b: Point, r0: number, r1 = r0): Field {
  const [u, v, w] = less(b, a)
  const long = u * u + v * v + w * w || 1e-9
  return (x, y, z) => {
    const [p, q, r] = [x - a[0], y - a[1], z - a[2]]
    const t = clamp((p * u + q * v + r * w) / long)
    return Math.sqrt((p - u * t) ** 2 + (q - v * t) ** 2 + (r - w * t) ** 2) - r0 - (r1 - r0) * t
  }
}
/** An egg, whose distance is good enough near its skin. */
export function egg([a, b, c]: Point, [rx, ry, rz]: Point): Field {
  return (x, y, z) => {
    const [p, q, r] = [(x - a) / rx, (y - b) / ry, (z - c) / rz]
    const k = Math.sqrt(p * p + q * q + r * r)
    return k * (k - 1) / (Math.sqrt((p / rx) ** 2 + (q / ry) ** 2 + (r / rz) ** 2) || 1e-9)
  }
}

const chance3 = (i: number, j: number, k: number) => { const n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; const m = Math.imul(n ^ (n >>> 13), 1274126177); return ((m ^ (m >>> 16)) >>> 0) / 4294967296 }
/** Smooth chance in space, 0 to 1. */
export function rough(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const ease = (t: number) => t * t * (3 - 2 * t)
  const [a, b, c] = [ease(x - i), ease(y - j), ease(z - k)]
  const row = (q: number, r: number) => { const from = chance3(i, j + q, k + r); return from + (chance3(i + 1, j + q, k + r) - from) * a }
  const sheet = (r: number) => { const from = row(0, r); return from + (row(1, r) - from) * b }
  const near = sheet(0)
  return near + (sheet(1) - near) * c
}

/** What the finish `cloth` can be. */
export const KIND = { plain: 0, check: 0.3, knit: 1, skin: 2, face: 3, shout: 3.5, hair: 4, leather: 5, scarf: 6, denim: 7, linen: 8, gloss: 9 } as const

/** How a skin is coloured, and where on the thing each of its corners is, for the finish to draw weave, strands and faces by. */
export interface Look {
  colour: string | ((x: number, y: number, z: number) => string); kind: number
  /** A sleeve has its own way along, and the trunk another: which of them a spot belongs to. Where two meet there is a seam. */
  part?: (x: number, y: number, z: number) => number
  spot?: (x: number, y: number, z: number, part: number) => Point
}

const BLOCK = 6
const colours = new Map<string, readonly number[]>()
const rgb = (hex: string) => { let found = colours.get(hex); if (!found) colours.set(hex, found = new Color(hex).toArray()); return found }

export class Clay {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly color: number[] = []
  private readonly spot: number[] = []
  private readonly index: number[] = []
  /** Everything after this is moved and turned so. */
  place: { at: Point; turn: number; size: number } = { at: [0, 0, 0], turn: 0, size: 1 }

  corner(p: Point, n: Point, colour: readonly number[], spot: Point, kind: number, shade = 1) {
    const { at, turn, size } = this.place
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    this.position.push(at[0] + (p[0] * c + p[2] * s) * size, at[1] + p[1] * size, at[2] + (p[2] * c - p[0] * s) * size)
    this.normal.push(n[0] * c + n[2] * s, n[1], n[2] * c - n[0] * s)
    this.color.push(colour[0] * shade, colour[1] * shade, colour[2] * shade)
    this.spot.push(...spot, kind)
    return this.position.length / 3 - 1
  }

  /**
   * Lays a skin over a field within a box, in squares of `cell` metres. What `near` tells is all that stands close by: it darkens the folds
   * and whatever lies against something else.
   */
  lay(field: Field, low: Point, high: Point, cell: number, { colour, kind, spot, part }: Look, near: Field = field) {
    const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((high[i] - low[i]) / cell / BLOCK) * BLOCK)
    const [sx, sy] = [nx + 1, (nx + 1) * (ny + 1)]
    const at = (i: number, j: number, k: number) => i + j * sx + k * sy
    const grid = new Float32Array(sy * (nz + 1)).fill(NaN)
    const active: [number, number, number][] = []
    const half = BLOCK * cell / 2
    const far = half * 1.75 * 1.35
    for (let k = 0; k < nz; k += BLOCK) for (let j = 0; j < ny; j += BLOCK) for (let i = 0; i < nx; i += BLOCK) {
      const middle = field(low[0] + i * cell + half, low[1] + j * cell + half, low[2] + k * cell + half)
      const close = Math.abs(middle) < far
      if (close) active.push([i, j, k])
      for (let c = 0; c <= BLOCK; c++) for (let b = 0; b <= BLOCK; b++) for (let a = 0; a <= BLOCK; a++) {
        const n = at(i + a, j + b, k + c)
        if (close && (Number.isNaN(grid[n]) || Math.abs(grid[n]) > 50)) grid[n] = field(low[0] + (i + a) * cell, low[1] + (j + b) * cell, low[2] + (k + c) * cell)
        else if (Number.isNaN(grid[n])) grid[n] = Math.sign(middle) * 99
      }
    }
    const made = new Map<number, number>()
    const parts = new Map<number, number>()
    const places: Point[] = []
    const first = this.position.length / 3
    const slope = (x: number, y: number, z: number, h: number): Point => [field(x + h, y, z) - field(x - h, y, z), field(x, y + h, z) - field(x, y - h, z), field(x, y, z + h) - field(x, y, z - h)]
    const point = (i: number, j: number, k: number): number => {
      const key = at(i, j, k)
      const known = made.get(key)
      if (known !== undefined) return known
      const sum = [0, 0, 0]
      let count = 0
      const edge = (a: number, b: number, c: number, axis: number) => {
        const [p, q] = [grid[at(i + a, j + b, k + c)], grid[at(i + a + (axis === 0 ? 1 : 0), j + b + (axis === 1 ? 1 : 0), k + c + (axis === 2 ? 1 : 0))]]
        if (p < 0 === q < 0) return
        const t = p / (p - q)
        sum[0] += a + (axis === 0 ? t : 0)
        sum[1] += b + (axis === 1 ? t : 0)
        sum[2] += c + (axis === 2 ? t : 0)
        count++
      }
      for (let axis = 0; axis < 3; axis++) for (const a of [0, 1]) for (const b of [0, 1]) { if (axis === 0) edge(0, a, b, 0); else if (axis === 1) edge(a, 0, b, 1); else edge(a, b, 0, 2) }
      if (!count) count = 1
      let [x, y, z] = [low[0] + (i + sum[0] / count) * cell, low[1] + (j + sum[1] / count) * cell, low[2] + (k + sum[2] / count) * cell]
      for (let n = 0; n < 2; n++) { // on to the surface itself
        const h = cell * 0.2
        const g = slope(x, y, z, h)
        const steep = (g[0] * g[0] + g[1] * g[1] + g[2] * g[2]) / (4 * h * h) || 1
        const by = clamp(field(x, y, z) / steep, -cell * 0.5, cell * 0.5) / (2 * h)
        x -= g[0] * by; y -= g[1] * by; z -= g[2] * by
      }
      const n = unit(slope(x, y, z, Math.max(0.003, cell * 0.2)))
      let shade = 0
      for (const h of [0.018, 0.05, 0.11]) shade += clamp((h - near(x + n[0] * h, y + n[1] * h, z + n[2] * h)) / h) / 3
      const mine = part?.(x, y, z) ?? 0
      const where = this.corner([x, y, z], n, rgb(typeof colour === 'string' ? colour : colour(x, y, z)), spot ? spot(x, y, z, mine) : [x, y, z], kind, 1 - (kind === KIND.face || kind === KIND.shout ? 0.42 : 0.72) * shade)
      if (part) { places[where - first] = [x, y, z]; parts.set(where, mine) }
      made.set(key, where)
      return where
    }
    /** A corner again, for a face that belongs to another part. */
    const again = new Map<string, number>()
    const of = (n: number, mine: number) => {
      if (!part || parts.get(n) === mine) return n
      const key = `${n} ${mine}`
      const known = again.get(key)
      if (known !== undefined) return known
      for (const list of [this.position, this.normal, this.color]) list.push(...list.slice(n * 3, n * 3 + 3))
      this.spot.push(...spot!(...places[n - first], mine), kind)
      const where = this.position.length / 3 - 1
      again.set(key, where)
      return where
    }
    const face = (flip: boolean, ...corners: number[]) => { const mine = parts.get(corners[0]) ?? 0; const [a, b, c, d] = corners.map((n) => of(n, mine)); if (flip) this.index.push(a, c, b, a, d, c); else this.index.push(a, b, c, a, c, d) }
    for (const [i0, j0, k0] of active) for (let k = k0; k < k0 + BLOCK; k++) for (let j = j0; j < j0 + BLOCK; j++) for (let i = i0; i < i0 + BLOCK; i++) {
      const here = grid[at(i, j, k)] < 0
      if (j && k && here !== grid[at(i + 1, j, k)] < 0) face(!here, point(i, j - 1, k - 1), point(i, j, k - 1), point(i, j, k), point(i, j - 1, k))
      if (i && k && here !== grid[at(i, j + 1, k)] < 0) face(!here, point(i - 1, j, k - 1), point(i - 1, j, k), point(i, j, k), point(i, j, k - 1))
      if (i && j && here !== grid[at(i, j, k + 1)] < 0) face(!here, point(i - 1, j - 1, k), point(i, j - 1, k), point(i, j, k), point(i - 1, j, k))
    }
  }

  /** A cloth over a grid of points, seen from both sides if it is `thick`. Rows and columns run so that its front is seen with them going right and up. */
  cloth(rows: readonly (readonly Point[])[], hex: string, kind: number, spots: (row: number, column: number) => Point, { thick = 0, shade = () => 1 }: { thick?: number; shade?: (row: number, column: number) => number } = {}) {
    const [n, m] = [rows.length, rows[0].length]
    const normals = rows.map((row, i) => row.map((_, j) => unit(cross(less(row[Math.min(m - 1, j + 1)], row[Math.max(0, j - 1)]), less(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j])))))
    for (const side of thick ? [1, -1] : [1]) {
      const from = rows.map((row, i) => row.map((p, j) => this.corner(add(p, normals[i][j], side * thick / 2), [normals[i][j][0] * side, normals[i][j][1] * side, normals[i][j][2] * side], rgb(hex), spots(i, j), kind, shade(i, j)))[0])
      for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) {
        const [a, b, c, d] = [from[i - 1] + j - 1, from[i - 1] + j, from[i] + j, from[i] + j - 1]
        if (side > 0) this.index.push(a, b, c, a, c, d)
        else this.index.push(a, c, b, a, d, c)
      }
    }
  }

  /** A sheet of points that know their own normals. */
  sheet(rows: readonly (readonly { p: Point; normal: Point; spot: Point }[])[], hex: string, kind: number, shade: (p: Point) => number) {
    const from = rows.map((row) => row.map(({ p, normal, spot }) => this.corner(p, normal, rgb(hex), spot, kind, shade(p)))[0])
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[0].length; j++) this.index.push(from[i - 1] + j - 1, from[i - 1] + j, from[i] + j, from[i - 1] + j - 1, from[i] + j, from[i] + j - 1)
  }

  get triangles() { return this.index.length / 3 }
  shape(): Shape { return shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3), spot: values(this.spot, 4) }, this.index) }
}

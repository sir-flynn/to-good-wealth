import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import { shapeOf, type Shape, values } from '../../kit/shape'

/** A ring of something drawn out along a line: its middle, half its width and height there, and for a horse which joints carry it. */
export interface Ring { at: Point; wide: number; high: number; colour?: string; joint?: number }

const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = (a: Point): Point => {
  const long = Math.hypot(...a) || 1
  return [a[0] / long, a[1] / long, a[2] / long]
}
const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Round and bent things, smoothly lit: people, a dog, a car, and horses with their joints. Its faces share their corners. */
export class Clay {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly color: number[] = []
  private readonly joint: number[] = []
  private readonly index: number[] = []
  /** Which limb comes next: see horse.ts. */
  limb = 0

  private corner(at: Point, normal: Point, { r, g, b }: Color, joint = 0) {
    this.position.push(...at)
    this.normal.push(...normal)
    this.color.push(r, g, b)
    this.joint.push(this.limb, joint)
    return this.position.length / 3 - 1
  }

  /** A skin over rings, closed and rounded at both ends. `side` is the way that `wide` is measured. */
  skin(rings: readonly Ring[], colour: string, sides = 8, side: Point = [1, 0, 0]) {
    const frames = rings.map(({ at, wide, high }, i) => {
      const way = unit(less(rings[Math.min(rings.length - 1, i + 1)].at, rings[Math.max(0, i - 1)].at))
      const up = unit(cross(way, side))
      return { at, wide, high, way, up, across: cross(up, way) }
    })
    const rows = frames.map(({ at, wide, high, way, up, across }, i) => {
      const [before, after] = [frames[Math.max(0, i - 1)], frames[Math.min(frames.length - 1, i + 1)]]
      const run = Math.hypot(...less(after.at, before.at)) || 1
      const tone = new Color(rings[i].colour ?? colour)
      return Array.from({ length: sides }, (_, n) => {
        const [c, s] = [Math.cos(n / sides * Math.PI * 2), Math.sin(n / sides * Math.PI * 2)]
        const out = [0, 1, 2].map((k) => at[k] + across[k] * c * wide + up[k] * s * high) as unknown as Point
        // steeper where the thing narrows
        const lean = ((before.wide - after.wide) * c * c + (before.high - after.high) * s * s) / run
        const normal = unit([0, 1, 2].map((k) => across[k] * c / Math.max(wide, 1e-3) + up[k] * s / Math.max(high, 1e-3)) as unknown as Point)
        return this.corner(out, unit([normal[0] + way[0] * lean, normal[1] + way[1] * lean, normal[2] + way[2] * lean]), tone, rings[i].joint)
      })
    })
    for (let i = 1; i < rows.length; i++) for (let n = 0; n < sides; n++) {
      const m = (n + 1) % sides
      const [a, b, c, d] = [rows[i - 1][n], rows[i - 1][m], rows[i][m], rows[i][n]]
      this.index.push(a, b, c, a, c, d)
    }
    for (const last of [false, true]) {
      const [i, row] = last ? [rings.length - 1, rows[rows.length - 1]] : [0, rows[0]]
      const { at, way, wide, high } = frames[i]
      const sign = last ? 1 : -1
      const reach = Math.min(wide, high) * 0.45 * sign
      const tip = this.corner([at[0] + way[0] * reach, at[1] + way[1] * reach, at[2] + way[2] * reach], [way[0] * sign, way[1] * sign, way[2] * sign], new Color(rings[i].colour ?? colour), rings[i].joint)
      for (let n = 0; n < sides; n++) this.index.push(...(last ? [row[n], row[(n + 1) % sides], tip] : [row[(n + 1) % sides], row[n], tip]))
    }
    return this
  }

  /** A limb from one point to another. */
  limbOf(a: Point, b: Point, from: number, to: number, colour: string, sides = 6) {
    const upright = Math.abs(unit(less(b, a))[0]) > 0.9
    return this.skin([{ at: a, wide: from, high: from }, { at: between(a, b, 0.5), wide: (from + to) / 2, high: (from + to) / 2 }, { at: b, wide: to, high: to }], colour, sides, upright ? [0, 0, 1] : [1, 0, 0])
  }

  /** Something like a ball, longer one way than another. */
  ball([u, y, v]: Point, [a, b, c]: Point, colour: string, sides = 8) {
    const rows = Math.max(3, sides >> 1)
    return this.skin(Array.from({ length: rows }, (_, i) => {
      const t = ((i + 0.5) / rows - 0.5) * Math.PI
      return { at: [u, y + Math.sin(t) * b, v] as const, wide: Math.cos(t) * a, high: Math.cos(t) * c }
    }), colour, sides)
  }

  /** A flat piece seen from both sides. */
  sheet(corners: readonly Point[], colour: string) {
    const tone = new Color(colour)
    const n = unit(cross(less(corners[1], corners[0]), less(corners[2], corners[0])))
    for (const way of [1, -1]) {
      const own = corners.map((at) => this.corner(at, [n[0] * way, n[1] * way, n[2] * way], tone))
      for (let i = 2; i < own.length; i++) this.index.push(...(way > 0 ? [own[0], own[i - 1], own[i]] : [own[0], own[i], own[i - 1]]))
    }
    return this
  }

  /** A box with its middle at a point, `turn` radians round. */
  box([u, y, v]: Point, [a, b, c]: Point, colour: string, turn = 0) {
    const [p, q] = [Math.cos(turn), Math.sin(turn)]
    const at = (x: number, h: number, z: number): Point => [u + x * a / 2 * p + z * c / 2 * q, y + h * b / 2, v + z * c / 2 * p - x * a / 2 * q]
    const tone = new Color(colour)
    for (const four of [[at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1)], [at(1, -1, -1), at(-1, -1, -1), at(-1, 1, -1), at(1, 1, -1)], [at(1, -1, 1), at(1, -1, -1), at(1, 1, -1), at(1, 1, 1)], [at(-1, -1, -1), at(-1, -1, 1), at(-1, 1, 1), at(-1, 1, -1)], [at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1)], [at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1)]]) {
      const n = unit(cross(less(four[1], four[0]), less(four[3], four[0])))
      const own = four.map((each) => this.corner(each, n, tone))
      this.index.push(own[0], own[1], own[2], own[0], own[2], own[3])
    }
    return this
  }

  /** `jointed` for what moves. */
  build(jointed = false): Shape {
    return shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3), ...(jointed && { joint: values(this.joint, 2) }) }, this.index)
  }
}

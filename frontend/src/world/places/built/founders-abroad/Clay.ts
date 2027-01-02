import { CatmullRomCurve3, Color, Matrix3, Matrix4, Vector3 } from 'three'
import type { Collector, Placing } from '../../kit/parts'
import { shapeOf, type Shape, values } from '../../kit/shape'

// Round and bent things, which the kit has none of: limbs, domes, baskets, leaves. After the one the photo safari has.

export type Three = readonly [x: number, y: number, z: number]
/** A place on a limb, and how thick it is there: across, and up where that differs. */
export type Station = readonly [x: number, y: number, z: number, wide: number, tall?: number]
/** A colour for all of it, or for each point by where it is. */
export type Tone = string | ((at: Vector3, along: number) => Color)
type At = (p: number, q: number, out: Vector3) => Vector3

class Bag { position: number[] = []; normal: number[] = []; color: number[] = []; metres: number[] = []; index: number[] = []; get count() { return this.position.length / 3 } }

const colours = new Map<string, Color>()
export const tone = (hex: string) => colours.get(hex) ?? colours.set(hex, new Color(hex)).get(hex)!
const [P, N, A, B] = Array.from({ length: 4 }, () => new Vector3())
const FULL = Math.PI * 2

/** Each finish makes one shape. Its points are shared and it is lit smoothly. */
export class Clay {
  private readonly bags = new Map<string, Bag>()
  private frame = new Matrix4()
  private facing = new Matrix3()

  /** With less than 1 for `fine`, everything round has fewer sides. */
  constructor(readonly fine = 1) {}

  /** Everything made by `make` stands in this frame, within the one that is set. */
  within(frame: Matrix4, make: () => void) {
    const [was, facing] = [this.frame, this.facing]
    this.frame = was.clone().multiply(frame)
    this.facing = new Matrix3().getNormalMatrix(this.frame)
    make()
    this.frame = was
    this.facing = facing
  }

  private bag(finish: string) { return this.bags.get(finish) ?? this.bags.set(finish, new Bag()).get(finish)! }

  private point(bag: Bag, at: Vector3, normal: Vector3, { r, g, b }: Color, s: number, t: number) {
    P.copy(at).applyMatrix4(this.frame)
    N.copy(normal).applyMatrix3(this.facing).normalize()
    bag.position.push(P.x, P.y, P.z)
    bag.normal.push(N.x, N.y, N.z)
    bag.color.push(r, g, b)
    bag.metres.push(s, t)
  }

  private sides = (many: number, least = 3) => Math.max(Math.min(many, least), Math.round(many * this.fine))

  /** A skin of so many pieces by so many, lit as one curve. `at` gives each point from two shares of 0 to 1, and it faces to where p × q points. */
  skin(finish: string, across: number, along: number, at: At, colour: Tone, [wide, long]: readonly [number, number] = [1, 1], ring = false) {
    const bag = this.bag(finish)
    const first = bag.count
    const row = across + 1
    const grid = Array.from({ length: row * (along + 1) }, (_, n) => at(n % row / across, Math.floor(n / row) / along, new Vector3()))
    const of = (i: number, j: number) => grid[j * row + i]
    grid.forEach((each, n) => {
      const [i, j] = [n % row, Math.floor(n / row)]
      const [west, east] = ring ? [i ? i - 1 : across - 1, i < across ? i + 1 : 1] : [Math.max(0, i - 1), Math.min(across, i + 1)]
      A.subVectors(of(east, j), of(west, j))
      if (A.lengthSq() < 1e-12) A.subVectors(of(east, j ? j - 1 : 1), of(west, j ? j - 1 : 1)) // at a tip all of them are one
      B.subVectors(of(i, Math.min(along, j + 1)), of(i, Math.max(0, j - 1)))
      this.point(bag, each, new Vector3().crossVectors(A, B).normalize(), typeof colour === 'string' ? tone(colour) : colour(each, j / along), i / across * wide, j / along * long)
    })
    for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
      const [a, b, c, d] = [first + j * row + i, first + j * row + i + 1, first + (j + 1) * row + i + 1, first + (j + 1) * row + i]
      for (const [x, y, z] of [[a, b, c], [a, c, d]]) if (!same(bag, x, y) && !same(bag, y, z) && !same(bag, z, x)) bag.index.push(x, y, z)
    }
  }

  /** A round limb through its stations, closed at both ends. */
  tube(finish: string, stations: readonly Station[], colour: Tone, sides = 8, steps = (stations.length - 1) * 2, up: Three = [0, 0, 1]) {
    const [round, along] = [this.sides(sides), Math.max(stations.length - 1, Math.round(steps * this.fine))]
    const line = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal')
    const last = stations.length - 1
    const thick = (t: number, which: 3 | 4) => {
      const i = Math.min(last - 1, Math.floor(t * last))
      const f = t * last - i
      const [from, to] = [i, i + 1].map((n) => stations[n][which] ?? stations[n][3])
      return from + (to - from) * f * f * (3 - 2 * f)
    }
    const upward = new Vector3(...up)
    const share = (j: number) => Math.min(along, Math.max(0, j - 1)) / along
    this.skin(finish, round, along + 2, (p, q, out) => {
      const j = Math.round(q * (along + 2))
      const t = share(j)
      line.getPoint(t, out)
      if (j === 0 || j === along + 2) return out // drawn in to a point, so that no end is open
      const way = line.getTangent(Math.min(0.999, Math.max(0.001, t)), A)
      const side = B.crossVectors(upward, way)
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0)
      side.normalize()
      const over = N.crossVectors(way, side)
      return out.addScaledVector(side, Math.sin(p * FULL) * thick(t, 3)).addScaledVector(over, -Math.cos(p * FULL) * thick(t, 4))
    }, typeof colour === 'string' ? colour : (at, q) => colour(at, share(Math.round(q * (along + 2)))), [1, line.getLength()], true)
  }

  /** A ball, pressed to any size. */
  ball(finish: string, [x, y, z]: Three, [a, b, c]: Three, colour: Tone, sides = 8) {
    const round = this.sides(sides, 5)
    this.skin(finish, round, Math.max(3, Math.round(round * 0.6)), (p, q, out) => out.set(x - Math.sin(p * FULL) * Math.sin(q * Math.PI) * a, y - Math.cos(q * Math.PI) * b, z - Math.cos(p * FULL) * Math.sin(q * Math.PI) * c), colour, [(a + c) * 3, b * 3], true)
  }

  /** Something turned about an upright: radius and height from its foot up. Its edges stay sharp unless it is `smooth`. */
  turned(finish: string, [x, z]: readonly [number, number], profile: readonly (readonly [radius: number, y: number])[], colour: Tone, sides = 10, smooth = false) {
    const round = this.sides(sides, 5)
    const spin = (r: number, y: number, p: number, out: Vector3) => out.set(x + Math.sin(p * FULL) * r, y, z + Math.cos(p * FULL) * r)
    if (smooth) {
      this.skin(finish, round, profile.length - 1, (p, q, out) => spin(...profile[Math.round(q * (profile.length - 1))], p, out), colour, [1, 1], true)
      return
    }
    for (let k = 1; k < profile.length; k++) {
      const [[r0, y0], [r1, y1]] = [profile[k - 1], profile[k]]
      this.skin(finish, round, 1, (p, q, out) => spin(r0 + (r1 - r0) * q, y0 + (y1 - y0) * q, p, out), colour, [(r0 + r1) * 3.14, Math.hypot(r1 - r0, y1 - y0)], true)
    }
  }

  /** A flat face, its corners anticlockwise as seen from its front. */
  face(finish: string, corners: readonly Three[], colour: string) {
    const bag = this.bag(finish)
    const first = bag.count
    const all = corners.map((each) => new Vector3(...each))
    const normal = new Vector3().crossVectors(A.subVectors(all[1], all[0]), B.subVectors(all[2], all[0])).normalize()
    const along = all[1].clone().sub(all[0]).normalize()
    const over = new Vector3().crossVectors(normal, along)
    for (const each of all) {
      const from = each.clone().sub(all[0])
      this.point(bag, each, normal, tone(colour), from.dot(along), from.dot(over))
    }
    for (let i = 2; i < all.length; i++) bag.index.push(first, first + i - 1, first + i)
  }

  /** A box between two corners, each the lesser and the greater. */
  box(finish: string, [x0, y0, z0]: Three, [x1, y1, z1]: Three, colour: string, skip = '') {
    const side = (name: string, ...corners: Three[]) => { if (!skip.includes(name)) this.face(finish, corners, colour) }
    side('s', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    side('n', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    side('e', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    side('w', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    side('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    side('b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }

  /** A straight round bar between two points. */
  bar(finish: string, a: Three, b: Three, thick: number, colour: string, sides = 5) {
    this.tube(finish, [[...a, thick], [...b, thick]], colour, sides, 1, Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.1 * Math.abs(a[2] - b[2]) ? [0, 1, 0] : [0, 0, 1])
  }

  /** What has been made, by its finish. */
  shapes(): Map<string, Shape> {
    return new Map([...this.bags].filter(([, bag]) => bag.index.length).map(([finish, { position, normal, color, metres, index }]) =>
      [finish, shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), metres: values(metres, 2) }, index)]))
  }

  /** Sets all of it down once. */
  raise(to: Collector, name: string, more: Partial<Placing> = {}) {
    for (const [finish, shape] of this.shapes()) to.add(shape, { name: `${name} ${finish}`, frame: 'building', finish, casts: true, receives: true, ...more })
  }
}

const same = ({ position: p }: Bag, a: number, b: number) => p[a * 3] === p[b * 3] && p[a * 3 + 1] === p[b * 3 + 1] && p[a * 3 + 2] === p[b * 3 + 2]

/** A frame that stands at a point, turned about the upright, as large as asked, and leaning. */
export const stand = ([x, y, z]: Three, turn = 0, size = 1, tilt = 0, roll = 0) =>
  new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeRotationX(tilt)).multiply(new Matrix4().makeRotationZ(roll)).scale(new Vector3(size, size, size))

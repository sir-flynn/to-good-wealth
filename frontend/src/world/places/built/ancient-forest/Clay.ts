import { CatmullRomCurve3, Color, Matrix3, Matrix4, Vector3 } from 'three'
import type { Collector, Placing } from '../../kit/parts'
import { shapeOf, type Shape, values } from '../../kit/shape'

export type Three = readonly [x: number, y: number, z: number]
/** A place on a limb, and how thick it is there. */
export type Station = readonly [x: number, y: number, z: number, thick: number]
/** How much moss lies on it, 0 to 1, and what is under it: 0 furrowed bark, 1 bark in scales, 2 broken wood, 3 anything smooth, 4 the end of a log. */
export type Coat = readonly [moss: number, under: number]
/** A share of how far along and how far round, where 0 is the underside. */
type Along<T> = T | ((along: number, round: number, at: Vector3) => T)

const colours = new Map<string, Color>()
export const tone = (hex: string) => colours.get(hex) ?? colours.set(hex, new Color(hex)).get(hex)!
export const mixed = (a: string, b: string, t: number) => tone(a).clone().lerp(tone(b), Math.min(1, Math.max(0, t)))
const of = <T>(what: Along<T>, along: number, round: number, at: Vector3) => (typeof what === 'function' ? (what as (along: number, round: number, at: Vector3) => T)(along, round, at) : what)

const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }
/** Smooth noise, 0 to 1. */
export function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [p, q] = [x - i, y - j].map((t) => t * t * (3 - 2 * t))
  return (hash(i, j) * (1 - p) + hash(i + 1, j) * p) * (1 - q) + (hash(i, j + 1) * (1 - p) + hash(i + 1, j + 1) * p) * q
}

const [P, N, A, B] = Array.from({ length: 4 }, () => new Vector3())

/** Round and bent things, as the kit has none: trunks, limbs, roots, beasts. All of one finish is one shape, its points shared, and lit smoothly. */
export class Clay {
  private position: number[] = []
  private normal: number[] = []
  private color: number[] = []
  private metres: number[] = []
  private coated: number[] = []
  private index: number[] = []
  private frame = new Matrix4()
  private facing = new Matrix3()
  coat: Along<Coat> = [0, 3]
  /** How uneven a limb is: the share of its thickness, and how many lumps to a metre. */
  lumps: readonly [share: number, often: number] = [0, 1]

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

  /** A skin of so many pieces by so many, lit as one curve. `at` gives each point from two shares of 0 to 1; faces look to where p × q points. */
  skin(across: number, along: number, at: (p: number, q: number, out: Vector3) => Vector3, colour: Along<string | Color>, size: readonly [number, number] | ((p: number, q: number) => readonly [number, number]) = [1, 1], ring = false) {
    const first = this.position.length / 3
    const grid = Array.from({ length: (across + 1) * (along + 1) }, (_, n) => at(n % (across + 1) / across, Math.floor(n / (across + 1)) / along, new Vector3()))
    const spot = (i: number, j: number) => grid[j * (across + 1) + i]
    grid.forEach((each, n) => {
      const [i, j] = [n % (across + 1), Math.floor(n / (across + 1))]
      const [west, east] = ring ? [i ? i - 1 : across - 1, i < across ? i + 1 : 1] : [Math.max(0, i - 1), Math.min(across, i + 1)]
      A.subVectors(spot(east, j), spot(west, j))
      if (A.lengthSq() < 1e-12) A.subVectors(spot(east, j ? j - 1 : 1), spot(west, j ? j - 1 : 1)) // at a tip all of them are one
      B.subVectors(spot(i, Math.min(along, j + 1)), spot(i, Math.max(0, j - 1)))
      N.crossVectors(A, B).applyMatrix3(this.facing).normalize()
      const [p, q] = [i / across, j / along]
      const tinted = of(colour, q, p, each)
      const { r, g, b } = typeof tinted === 'string' ? tone(tinted) : tinted
      const coat = of(this.coat, q, p, each)
      P.copy(each).applyMatrix4(this.frame)
      this.position.push(P.x, P.y, P.z)
      this.normal.push(N.x, N.y, N.z)
      this.color.push(r, g, b)
      this.metres.push(...(typeof size === 'function' ? size(p, q) : [p * size[0], q * size[1]]))
      this.coated.push(...coat)
    })
    for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
      const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]
      const [w, x, y, z] = [a, b, c, d].map(([k, l]) => first + l * (across + 1) + k)
      if (spot(a[0], a[1]).distanceToSquared(spot(b[0], b[1])) > 1e-10) this.index.push(w, x, y)
      if (spot(c[0], c[1]).distanceToSquared(spot(d[0], d[1])) > 1e-10) this.index.push(w, y, z)
    }
  }

  /** A limb through its stations, round and uneven, closed at both ends. Returns where a spot of its skin is, `lift` metres out, so that more can be set on it. */
  tube(stations: readonly Station[], colour: Along<string | Color>, sides = 8, steps = (stations.length - 1) * 3) {
    const [round, along] = [Math.max(3, Math.round(sides * this.fine)), Math.max(stations.length - 1, Math.round(steps * this.fine))]
    const line = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal')
    const last = stations.length - 1
    const [share, often] = this.lumps
    const thick = (t: number) => {
      const i = Math.min(last - 1, Math.floor(t * last))
      const f = t * last - i
      return stations[i][3] * (1 - f) + stations[i + 1][3] * f
    }
    const long = line.getLength()
    const wide = stations.reduce((sum, [, , , w]) => sum + w, 0) / stations.length * 6.283
    // a frame is carried along the limb, so that it is never twisted, upright as it may be
    const [ways, sidesOf] = [[] as Vector3[], [] as Vector3[]]
    for (let j = 0; j <= along; j++) {
      const way = line.getTangent(Math.min(0.999, Math.max(0.001, j / along)), new Vector3())
      const side = j ? sidesOf[j - 1].clone() : new Vector3().crossVectors(Math.abs(way.y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0), way)
      sidesOf.push(side.addScaledVector(way, -side.dot(way)).normalize())
      ways.push(way)
    }
    const spot = (t: number, p: number, lift = 0, out = new Vector3()) => {
      const j = Math.min(along, Math.max(0, t * along))
      const i = Math.min(along - 1, Math.floor(j))
      const side = A.copy(sidesOf[i]).lerp(sidesOf[i + 1], j - i).normalize()
      const over = B.crossVectors(N.copy(ways[i]).lerp(ways[i + 1], j - i), side).normalize()
      const a = p * Math.PI * 2
      line.getPoint(t, out)
      const r = thick(t) * (1 + share * (noise(t * long * often + Math.cos(a) * 1.3, Math.sin(a) * 1.3 + long * 7.7) - 0.4) * 2) + lift
      return out.addScaledVector(side, Math.sin(a) * r).addScaledVector(over, -Math.cos(a) * r)
    }
    const [middle, rows] = [new Vector3(), along + 2]
    const of = (j: number) => Math.min(along, Math.max(0, j - 1)) / along
    this.skin(round, rows, (p, q, out) => {
      const j = Math.round(q * rows)
      return j === 0 || j === rows ? out.copy(line.getPoint(of(j), middle)) : spot(of(j), p === 1 ? 0 : p, 0, out)
    }, colour, (p, q) => { const t = of(Math.round(q * rows)); return [(p - 0.5) * 6.283 * thick(t), (q - 0.5) * wide * 0.1 + t * long] }, true)
    return { at: spot, long, way: (t: number) => line.getTangent(Math.min(0.999, Math.max(0.001, t)), new Vector3()), thick }
  }

  ball([x, y, z]: Three, [a, b, c]: Three, colour: Along<string | Color>, sides = 8) {
    const round = Math.max(5, Math.round(sides * this.fine))
    this.skin(round, Math.max(3, Math.round(round * 0.6)), (p, q, out) => out.set(x - Math.sin(p * 6.28318) * Math.sin(q * 3.14159) * a, y - Math.cos(q * 3.14159) * b, z - Math.cos(p * 6.28318) * Math.sin(q * 3.14159) * c), colour, [(a + c) * 3, b * 3], true)
  }

  /** A flat face, its corners anticlockwise as seen from its front. */
  face(corners: readonly Three[], colour: string, turned = false) {
    const first = this.position.length / 3
    const all = corners.map((each) => new Vector3(...each))
    const normal = new Vector3().crossVectors(A.subVectors(all[1], all[0]), B.subVectors(all[2], all[0])).normalize()
    const along = all[1].clone().sub(all[0]).normalize()
    const over = new Vector3().crossVectors(normal, along)
    const { r, g, b } = tone(colour)
    N.copy(normal).applyMatrix3(this.facing).normalize()
    for (const each of all) {
      P.copy(each).applyMatrix4(this.frame)
      this.position.push(P.x, P.y, P.z)
      this.normal.push(N.x, N.y, N.z)
      this.color.push(r, g, b)
      const [s, t] = [A.subVectors(each, all[0]).dot(along), A.dot(over)]
      this.metres.push(...(turned ? [t, s] : [s, t]))
      this.coated.push(...of(this.coat, 0, 0, each))
    }
    for (let i = 2; i < all.length; i++) this.index.push(first, first + i - 1, first + i)
  }

  /** A box; its grain runs along its longest side. */
  box([x0, y0, z0]: Three, [x1, y1, z1]: Three, colour: string, skip = '') {
    const [x, y, z] = [x1 - x0, y1 - y0, z1 - z0]
    const side = (name: string, upright: boolean, ...corners: Three[]) => { if (!skip.includes(name)) this.face(corners, colour, !upright) }
    side('s', y > x, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    side('n', y > x, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    side('e', y > z, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    side('w', y > z, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    side('t', z > x, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    side('b', z > x, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }

  shape(): Shape {
    return shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3), metres: values(this.metres, 2), coat: values(this.coated, 2) }, this.index)
  }

  raise(to: Collector, name: string, finish = 'wood', more: Partial<Placing> = {}) {
    if (this.index.length) to.add(this.shape(), { name: `forest ${name}`, frame: 'building', finish, casts: true, receives: true, ...more })
  }
}

/** A frame that stands at a point, turned about the upright, and as large as asked. */
export const stand = ([x, y, z]: Three, turn = 0, size = 1, tilt = 0, roll = 0) =>
  new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeRotationX(tilt)).multiply(new Matrix4().makeRotationZ(roll)).scale(new Vector3(size, size, size))

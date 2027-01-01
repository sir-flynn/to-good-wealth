import { CatmullRomCurve3, Color, Matrix3, Matrix4, Vector3 } from 'three'
import type { Collector, Placing } from '../../kit/parts'
import { shapeOf, type Shape, values } from '../../kit/shape'
import { LOOSE } from './measures'

export type Three = readonly [x: number, y: number, z: number]
/** A place on a limb, and how thick it is there: across, and up where that differs. */
export type Station = readonly [x: number, y: number, z: number, wide: number, tall?: number]
/** A colour for all of it, or for each point: how far along, how far round (0 and 1 are its underside), and where. */
export type Tone = string | ((along: number, round: number, at: Vector3) => Color)
/** What a coat of fur needs to know of a point: how open its spots are, and how large. */
export type Coat = readonly [open: number, size: number]

class Bag { position: number[] = []; normal: number[] = []; color: number[] = []; metres: number[] = []; coat: number[] = []; index: number[] = []; get count() { return this.position.length / 3 } }

const colours = new Map<string, Color>()
export const tone = (hex: string) => colours.get(hex) ?? colours.set(hex, new Color(hex)).get(hex)!
export const mixed = (a: string, b: string, t: number) => tone(a).clone().lerp(tone(b), Math.min(1, Math.max(0, t)))
const [P, N, A, B] = Array.from({ length: 4 }, () => new Vector3())

/** Round and bent things, as the kit has none: limbs, hides, boulders, cloth that sags. Each finish makes one shape, its points shared, and lit smoothly. */
export class Clay {
  private readonly bags = new Map<string, Bag>()
  private frame = new Matrix4()
  private facing = new Matrix3()
  coat: Coat = [1, 1]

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
    bag.coat.push(...this.coat)
  }

  /** A skin of so many pieces by so many, fewer where less is asked for, lit as one curve. `at` gives each point from two shares of 0 to 1; faces look to where p × q points. */
  skin(finish: string, across: number, along: number, at: (p: number, q: number, out: Vector3) => Vector3, colour: Tone, size?: readonly [number, number], ring?: boolean) {
    const fewer = (pieces: number) => Math.max(Math.min(pieces, 2), Math.round(pieces * Math.min(1, this.fine)))
    this.lay(finish, fewer(across), fewer(along), at, colour, size, ring)
  }

  private lay(finish: string, across: number, along: number, at: (p: number, q: number, out: Vector3) => Vector3, colour: Tone, size: readonly [number, number] = [1, 1], ring = false) {
    const bag = this.bag(finish)
    const first = bag.count
    const grid = Array.from({ length: (across + 1) * (along + 1) }, (_, n) => at(n % (across + 1) / across, Math.floor(n / (across + 1)) / along, new Vector3()))
    const of = (i: number, j: number) => grid[j * (across + 1) + i]
    const normals = grid.map((_, n) => {
      const [i, j] = [n % (across + 1), Math.floor(n / (across + 1))]
      const [west, east] = ring ? [i ? i - 1 : across - 1, i < across ? i + 1 : 1] : [Math.max(0, i - 1), Math.min(across, i + 1)]
      A.subVectors(of(east, j), of(west, j))
      if (A.lengthSq() < 1e-12) A.subVectors(of(east, j ? j - 1 : 1), of(west, j ? j - 1 : 1)) // at a tip all of them are one
      B.subVectors(of(i, Math.min(along, j + 1)), of(i, Math.max(0, j - 1)))
      return new Vector3().crossVectors(A, B).normalize()
    })
    grid.forEach((each, n) => {
      const [p, q] = [n % (across + 1) / across, Math.floor(n / (across + 1)) / along]
      this.point(bag, each, normals[n], typeof colour === 'string' ? tone(colour) : colour(q, p, each), p * size[0], q * size[1])
    })
    for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
      const [a, b, c, d] = [first + j * (across + 1) + i, first + j * (across + 1) + i + 1, first + (j + 1) * (across + 1) + i + 1, first + (j + 1) * (across + 1) + i]
      for (const [x, y, z] of [[a, b, c], [a, c, d]]) if (!same(bag, x, y) && !same(bag, y, z) && !same(bag, z, x)) bag.index.push(x, y, z)
    }
  }

  /** A limb through its stations, round, closed at both ends. Returns where a spot of its skin is, so that more can be set on it. */
  tube(finish: string, stations: readonly Station[], colour: Tone, sides = 8, steps = (stations.length - 1) * 3, up: Three = [0, 1, 0]) {
    const [round, along] = [Math.max(3, Math.round(sides * this.fine)), Math.max(stations.length - 1, Math.round(steps * this.fine))]
    const line = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal')
    const last = stations.length - 1
    const thick = (t: number, which: 3 | 4) => {
      const i = Math.min(last - 1, Math.floor(t * last))
      const f = t * last - i
      const of = (n: number) => { const each = stations[Math.min(last, Math.max(0, n))]; return each[which] ?? each[3] }
      const [a, b, c, d] = [of(i - 1), of(i), of(i + 1), of(i + 2)]
      return Math.max(0, b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))))
    }
    const upward = new Vector3(...up)
    const long = line.getLength()
    const wide = stations.reduce((sum, [, , , w]) => sum + w, 0) / stations.length * 6.283
    const spot = (t: number, p: number, out: Vector3, lift = 0) => {
      const way = line.getTangent(Math.min(0.999, Math.max(0.001, t)), A)
      const side = B.crossVectors(upward, way)
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0)
      side.normalize()
      const over = N.crossVectors(way, side)
      const a = p * Math.PI * 2
      line.getPoint(t, out)
      return out.addScaledVector(side, Math.sin(a) * (thick(t, 3) + lift)).addScaledVector(over, -Math.cos(a) * (thick(t, 4) + lift))
    }
    // the ends are drawn in to a point within a short way, so that none is open
    const ends = (j: number) => (j === 0 || j === along + 2 ? 0 : 1)
    const share = (j: number) => Math.min(along, Math.max(0, j - 1)) / along
    const middle = new Vector3()
    this.lay(finish, round, along + 2, (p, q, out) => {
      const j = Math.round(q * (along + 2))
      spot(share(j), p, out)
      return ends(j) ? out : out.copy(line.getPoint(share(j), middle))
    }, typeof colour === 'string' ? colour : (q, p, at) => colour(share(Math.round(q * (along + 2))), p, at), [wide, long], true)
    return (t: number, p: number, lift = 0) => spot(t, p, new Vector3(), lift)
  }

  /** A ball, pressed to any size. */
  ball(finish: string, [x, y, z]: Three, [a, b, c]: Three, colour: Tone, sides = 8, frame?: Matrix4) {
    const round = Math.max(5, Math.round(sides * this.fine))
    const make = () => this.lay(finish, round, Math.max(3, Math.round(round * 0.6)), (p, q, out) => out.set(x - Math.sin(p * 6.28318) * Math.sin(q * 3.14159) * a, y - Math.cos(q * 3.14159) * b, z - Math.cos(p * 6.28318) * Math.sin(q * 3.14159) * c), colour, [(a + c) * 3, b * 3], true)
    if (frame) this.within(frame, make)
    else make()
  }

  /** Something turned about an upright: radius and height from its foot up. */
  turned(finish: string, [x, z]: readonly [number, number], profile: readonly (readonly [radius: number, y: number])[], colour: string, sides = 10) {
    const round = Math.max(5, Math.round(sides * this.fine))
    for (let k = 1; k < profile.length; k++) { // each piece by itself, so that its edges stay sharp
      const [[r0, y0], [r1, y1]] = [profile[k - 1], profile[k]]
      this.lay(finish, round, 1, (p, q, out) => out.set(x + Math.sin(p * 6.28318) * (r0 + (r1 - r0) * q), y0 + (y1 - y0) * q, z + Math.cos(p * 6.28318) * (r0 + (r1 - r0) * q)), colour, [(r0 + r1) * 3.14, Math.hypot(r1 - r0, y1 - y0)], true)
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
    for (const each of all) this.point(bag, each, normal, tone(colour), A.subVectors(each, all[0]).dot(along), A.dot(over))
    for (let i = 2; i < all.length; i++) bag.index.push(first, first + i - 1, first + i)
  }

  box(finish: string, [x0, y0, z0]: Three, [x1, y1, z1]: Three, colour: string, skip = '') {
    const side = (name: string, ...corners: Three[]) => { if (!skip.includes(name)) this.face(finish, corners, colour) }
    side('s', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    side('n', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    side('e', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    side('w', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    side('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    side('b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }

  /** A plate cut to an outline of x and y, anticlockwise, between two depths. */
  plate(finish: string, outline: readonly (readonly [number, number])[], [back, front]: readonly [number, number], colour: string) {
    this.face(finish, outline.map(([x, y]): Three => [x, y, front]), colour)
    this.face(finish, outline.map(([x, y]): Three => [x, y, back]).reverse(), colour)
    outline.forEach(([x, y], i) => {
      const [a, b] = outline[(i + 1) % outline.length]
      this.face(finish, [[x, y, back], [a, b, back], [a, b, front], [x, y, front]], colour)
    })
  }

  /** A straight bar between two points. */
  bar(finish: string, a: Three, b: Three, thick: number, colour: string, sides = 5) {
    this.tube(finish, [[...a, thick], [...b, thick]], colour, sides, 1, Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) < 0.1 * Math.abs(a[1] - b[1]) ? [0, 0, 1] : [0, 1, 0])
  }

  /** A stick of three sides and no ends, for what is a few dots thick. */
  stick(finish: string, a: Three, b: Three, [foot, tip]: readonly [number, number], colour: string) {
    const [from, to] = [new Vector3(...a), new Vector3(...b)]
    const way = to.clone().sub(from).normalize()
    const side = new Vector3(Math.abs(way.y) > 0.8 ? 1 : 0, Math.abs(way.y) > 0.8 ? 0 : 1, 0).cross(way).normalize()
    const over = way.clone().cross(side)
    const points = [0, 1, 2].flatMap((i) => {
      const light = side.clone().multiplyScalar(Math.cos(i * 2.0944)).addScaledVector(over, Math.sin(i * 2.0944))
      return ([[from, foot], [to, tip]] as const).map(([end, thick], t) => ({ at: end.clone().addScaledVector(light, thick), light, colour: tone(colour), s: i * foot * 2, t: t * from.distanceTo(to) }))
    })
    this.put(finish, points, [0, 1, 2].flatMap((i) => { const [p, q] = [i * 2, (i + 1) % 3 * 2]; return [p, q, q + 1, p, q + 1, p + 1] }))
  }

  /** Any triangles, for what is none of the above: each point with the way its light falls. */
  put(finish: string, points: readonly { at: Vector3; light: Vector3; colour: Color; s: number; t: number }[], index: readonly number[]) {
    const bag = this.bag(finish)
    const first = bag.count
    for (const { at, light, colour, s, t } of points) this.point(bag, at, light, colour, s, t)
    bag.index.push(...index.map((i) => first + i))
  }

  /** What has been made, by its finish. */
  shapes(): Map<string, Shape> {
    return new Map([...this.bags].filter(([, bag]) => bag.index.length).map(([finish, { position, normal, color, metres, coat, index }]) => [finish, shapeOf({
      position: values(position, 3), normal: values(normal, 3), color: values(color, 3), [finish === LOOSE.thorn ? 'uv' : 'metres']: values(metres, 2), ...(finish === 'leopard' && { coat: values(coat, 2) }),
    }, index)]))
  }

  /** Sets all of it down once. */
  raise(to: Collector, name: string, more: Partial<Placing> = {}) {
    for (const [finish, shape] of this.shapes()) to.add(shape, { name: `${name} ${finish}`, frame: 'building', finish, casts: true, receives: true, ...more })
  }
}

const same = ({ position: p }: Bag, a: number, b: number) => p[a * 3] === p[b * 3] && p[a * 3 + 1] === p[b * 3 + 1] && p[a * 3 + 2] === p[b * 3 + 2]

/** A frame that stands at a point, turned about the upright, and as large as asked. */
export const stand = ([x, y, z]: Three, turn = 0, size = 1, tilt = 0, roll = 0) =>
  new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeRotationX(tilt)).multiply(new Matrix4().makeRotationZ(roll)).scale(new Vector3(size, size, size))

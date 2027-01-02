import { Color, Matrix4, Vector3 } from 'three'
import type { Collector, Placing, Stand } from '../parts'
import { shapeOf, values } from '../shape'

export type At = readonly [x: number, y: number, z: number]
type Tint = string | ((i: number, j: number) => string)

/** What lifts a thing that floats: the swell at this spot, how much of it, and how much its bow and stern do. The place's own shader reads it, as `ride`. */
export type Ride = readonly [u: number, v: number, lift: number, pitch: number]
export interface Bag { position: number[]; normal: number[]; metres: number[]; color: number[]; ride: number[]; index: number[] }

const colours = new Map<string, Color>()
const rgb = (hex: string) => {
  let found = colours.get(hex)
  if (!found) colours.set(hex, found = new Color(hex))
  return found
}
const [A, B, C, N] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
const TAU = Math.PI * 2

/** Round and bent things that share their corners, so that a ship of pipes, tubes and plates weighs little. The places that lie at sea are built of it. Every face may be turned and moved by `place`. */
export class Solid {
  place = new Matrix4()
  /** For what floats, set before its first piece. */
  ride: Ride | null = null
  readonly bags = new Map<string, Bag>()

  /** `sides` is how many a pipe as thick as an arm has. */
  constructor(readonly sides = 8) {}

  private bag(finish: string): Bag {
    let bag = this.bags.get(finish)
    if (!bag) this.bags.set(finish, bag = { position: [], normal: [], metres: [], color: [], ride: [], index: [] })
    return bag
  }

  private corner(bag: Bag, at: Vector3, normal: Vector3, metres: readonly [number, number], colour: string) {
    at.applyMatrix4(this.place)
    normal.transformDirection(this.place)
    const { r, g, b } = rgb(colour)
    bag.position.push(at.x, at.y, at.z)
    bag.normal.push(normal.x, normal.y, normal.z)
    bag.metres.push(...metres)
    bag.color.push(r, g, b)
    if (this.ride) bag.ride.push(...this.ride)
    return bag.position.length / 3 - 1
  }

  /** A flat face with its corners anticlockwise as seen from in front. */
  face(finish: string, points: readonly At[], colour: string) {
    const bag = this.bag(finish)
    N.set(0, 0, 0)
    points.forEach((_, i) => { // whatever its corners, and even if two are the same
      A.set(...points[i])
      B.set(...points[(i + 1) % points.length])
      N.add(C.crossVectors(A, B))
    })
    N.normalize()
    const flat = Math.abs(N.y) > 0.9
    const side = Math.abs(N.x) > Math.abs(N.z)
    const normal = N.clone()
    const first = points.map(([x, y, z]) => this.corner(bag, A.set(x, y, z), B.copy(normal), flat ? [x, z] : [side ? z : x, y], colour))[0]
    for (let i = 1; i < points.length - 1; i++) bag.index.push(first, first + i, first + i + 1)
  }

  /** A box between two corners; `skip` leaves out its underside 'b' or its top 't'. */
  box(finish: string, [x0, y0, z0]: At, [x1, y1, z1]: At, colour: string, skip = '', top = colour) {
    this.face(finish, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], colour)
    this.face(finish, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], colour)
    this.face(finish, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], colour)
    this.face(finish, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], colour)
    if (!skip.includes('t')) this.face(finish, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], top)
    if (!skip.includes('b')) this.face(finish, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], colour)
  }

  /** A room seen from inside: floor, ceiling and walls, open towards the stern. */
  room(finish: string, [x0, y0, z0]: At, [x1, y1, z1]: At, wall: string, floor: string) {
    this.face(finish, [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], wall)
    this.face(finish, [[x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]], wall)
    this.face(finish, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], wall)
    this.face(finish, [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], floor)
    this.face(finish, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], wall)
  }

  /** An upright block on any plan that bulges outwards everywhere, drawn clockwise as seen from above. */
  prism(finish: string, plan: readonly (readonly [x: number, z: number])[], y0: number, y1: number, colour: string, { top = colour, under = false, roof = finish }: { top?: string | null; under?: boolean; roof?: string } = {}) {
    plan.forEach(([x, z], i) => {
      const [p, q] = plan[(i + 1) % plan.length]
      this.face(finish, [[p, y0, q], [x, y0, z], [x, y1, z], [p, y1, q]], colour)
    })
    if (top) this.face(roof, plan.map(([x, z]): At => [x, y1, z]).reverse(), top)
    if (under) this.face(finish, plan.map(([x, z]): At => [x, y0, z]), colour)
  }

  /** A skin over a net of points, smooth unless it is folded: `at(s, t)` for both from 0 to 1. `metres` is where each lies on the surface. */
  skin(finish: string, across: number, up: number, at: (s: number, t: number) => At, colour: Tint, { flip = false, metres = (s: number, t: number) => [s, t] as const, lines = null as readonly number[] | null } = {}) {
    const bag = this.bag(finish)
    const first = bag.position.length / 3
    const E = 1e-3
    for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
      const [s, t] = [lines ? lines[i] : i / across, j / up]
      const [s0, s1, t0, t1] = [Math.max(0, s - E), Math.min(1, s + E), Math.max(0, t - E), Math.min(1, t + E)]
      A.set(...at(s1, t)).sub(B.set(...at(s0, t)))
      C.set(...at(s, t1)).sub(B.set(...at(s, t0)))
      // where a side has shrunk to a point, the way it runs is read a little further in
      const [si, ti] = [s > 0.5 ? s - 0.01 : s + 0.01, t > 0.5 ? t - 0.01 : t + 0.01]
      if (A.lengthSq() < 1e-13) A.set(...at(s1, ti)).sub(B.set(...at(s0, ti)))
      if (C.lengthSq() < 1e-13) C.set(...at(si, t1)).sub(B.set(...at(si, t0)))
      N.crossVectors(A, C).normalize()
      if (flip) N.negate()
      this.corner(bag, A.set(...at(s, t)), N, metres(s, t), typeof colour === 'string' ? colour : colour(i, j))
    }
    const row = across + 1
    for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
      const a = first + j * row + i
      if (flip) bag.index.push(a, a + row, a + 1, a + 1, a + row, a + row + 1)
      else bag.index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row)
    }
  }

  /** A pipe along a line of points, as thick as `r` or from one thickness to another, its ends closed. */
  pipe(finish: string, line: readonly At[], r: number | readonly [number, number], colour: string, sides = this.sides) {
    const bag = this.bag(finish)
    const points = line.map((p) => new Vector3(...p))
    const last = points.length - 1
    const ways = points.map((_, i) => points[Math.min(last, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize())
    const [r0, r1] = typeof r === 'number' ? [r, r] : r
    const side = new Vector3(Math.abs(ways[0].y) > 0.9 ? 1 : 0, Math.abs(ways[0].y) > 0.9 ? 0 : 1, 0).cross(ways[0]).normalize()
    const up = new Vector3()
    const first = bag.position.length / 3
    let run = 0
    points.forEach((p, i) => {
      if (i) run += p.distanceTo(points[i - 1])
      side.addScaledVector(ways[i], -side.dot(ways[i])).normalize()
      up.crossVectors(ways[i], side)
      const thick = r0 + (r1 - r0) * i / last
      for (let k = 0; k <= sides; k++) {
        const a = k / sides * TAU
        N.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a))
        this.corner(bag, A.copy(p).addScaledVector(N, thick), B.copy(N), [k / sides, run], colour)
      }
    })
    for (let i = 0; i < last; i++) for (let k = 0; k < sides; k++) {
      const a = first + i * (sides + 1) + k
      bag.index.push(a, a + 1, a + sides + 1, a + 1, a + sides + 2, a + sides + 1)
    }
    if (Math.max(r0, r1) < 0.05) return
    for (const [i, face, thick] of [[0, -1, r0], [last, 1, r1]] as const) {
      const way = ways[i]
      up.crossVectors(way, side)
      const rim = Array.from({ length: sides }, (_, k) => {
        const a = k / sides * TAU * face
        N.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a))
        return A.copy(points[i]).addScaledVector(N, thick).toArray() as unknown as At
      })
      this.face(finish, rim, colour)
    }
  }

  /** A turned thing about an upright line: radius and height at each step from the foot up. */
  lathe(finish: string, [x, z]: readonly [number, number], profile: readonly (readonly [radius: number, y: number])[], colour: string, sides = this.sides * 2) {
    const ring = (r: number, y: number, k: number): At => [x + Math.sin(k / sides * TAU) * r, y, z + Math.cos(k / sides * TAU) * r]
    for (let i = 1; i < profile.length; i++) {
      const [[r0, y0], [r1, y1]] = [profile[i - 1], profile[i]]
      if (Math.abs(y1 - y0) < 1e-3 && r1 < 1e-3) this.face(finish, Array.from({ length: sides }, (_, k) => ring(r0, y0, k)), colour)
      else this.skin(finish, sides, 1, (s, t) => ring(Math.max(1e-4, r0 + (r1 - r0) * t), y0 + (y1 - y0) * t, s * sides), colour)
    }
  }

  ball(finish: string, [x, y, z]: At, [a, b, c]: At, colour: string, sides = this.sides + 2) {
    this.skin(finish, sides, Math.max(3, sides >> 1), (s, t) => {
      const [turn, up] = [s * TAU, (t - 0.5) * Math.PI]
      return [x + Math.sin(turn) * Math.cos(up) * a, y + Math.sin(up) * b, z + Math.cos(turn) * Math.cos(up) * c]
    }, colour)
  }

  /** Hands everything over, one part for each finish. */
  raise(to: Collector, name: string, about: Partial<Placing> = {}) {
    for (const { finish, shape } of this.shapes()) to.add(shape, { name: `${name} ${finish}`, frame: 'building', finish, casts: true, receives: true, ...about })
  }

  /** The same, set down many times. */
  raiseCrowd(to: Collector, name: string, stands: Stand[], about: Partial<Placing> = {}) {
    for (const { finish, shape } of this.shapes()) to.crowd(to.shape(`${name} ${finish}`, () => shape), stands, { name: `${name} ${finish}`, frame: 'building', finish, ...about })
  }

  private shapes() {
    return [...this.bags].map(([finish, { position, normal, metres, color, ride, index }]) => ({ finish, shape: shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 3), ...(ride.length && { ride: values(ride, 4) }) }, index) }))
  }
}

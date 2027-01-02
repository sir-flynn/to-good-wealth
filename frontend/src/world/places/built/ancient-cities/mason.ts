import { Color, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { offset, type Profile } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import type { Collector, Placing } from '../../kit/parts'
import { shapeOf, type Shape, values } from '../../kit/shape'

// The kit builds of single faces. So many towers, bells, rings and limbs stand here that they are made of nets, which share their corners: they
// are lit as round things are, and take a third of the room.

const tones = new Map<string, readonly [number, number, number]>()
export function tone(hex: string, by = 1): readonly [number, number, number] {
  let found = tones.get(hex)
  if (!found) {
    const { r, g, b } = new Color(hex)
    tones.set(hex, found = [r, g, b])
  }
  return by === 1 ? found : [found[0] * by, found[1] * by, found[2] * by]
}
type Tone = readonly [number, number, number]
type Paint = string | ((row: number, column: number) => Tone)

interface Bag { position: number[]; normal: number[]; color: number[]; metres: number[]; index: number[] }
/** A way through one side of an outline: from and to along it, and how high. Nothing that `sweep` draws lower than that crosses it. */
export interface Gap { from: number; to: number; top: number }
interface Sweep { /** How light each line of the profile is: less than 1 under a ledge and in a corner. */ dim?: readonly number[]; closed?: boolean; gaps?: ReadonlyMap<number, Gap>; skip?: readonly number[] }

const V = new Vector3()

export class Mason {
  group = 'own temple'
  /** Darkens whatever comes next, where little light gets in. */
  shade = 1
  private at: Matrix4 | null = null
  private readonly bags = new Map<string, Bag>()

  /** Whatever `draw` makes is set down there, turned anticlockwise by so many radians. */
  put([u, y, v]: Point, turn: number, size: number, draw: () => void) {
    const before = this.at
    const here = new Matrix4().makeRotationY(turn).scale(V.set(size, size, size)).setPosition(u, y, v)
    this.at = before ? before.clone().multiply(here) : here
    draw()
    this.at = before
  }

  private bag(finish: string): Bag {
    const key = `${this.group}|${finish}`
    let bag = this.bags.get(key)
    if (!bag) this.bags.set(key, bag = { position: [], normal: [], color: [], metres: [], index: [] })
    return bag
  }

  private point({ position, color, metres }: Bag, p: Point, [r, g, b]: Tone, m: Spot) {
    V.set(...p)
    if (this.at) V.applyMatrix4(this.at)
    position.push(V.x, V.y, V.z)
    color.push(r * this.shade, g * this.shade, b * this.shade)
    metres.push(m[0], m[1])
  }

  /** Lights the corners from `first` on by the faces that meet there. */
  private settle({ position, normal, index }: Bag, first: number, faces: number) {
    for (let n = normal.length; n < position.length; n++) normal.push(0)
    for (let i = faces; i < index.length; i += 3) {
      const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
      const [px, py, pz] = [position[b] - position[a], position[b + 1] - position[a + 1], position[b + 2] - position[a + 2]]
      const [qx, qy, qz] = [position[c] - position[a], position[c + 1] - position[a + 1], position[c + 2] - position[a + 2]]
      const n = [py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx]
      for (const corner of [a, b, c]) for (let k = 0; k < 3; k++) normal[corner + k] += n[k]
    }
    for (let n = first * 3; n < normal.length; n += 3) {
      const long = Math.hypot(normal[n], normal[n + 1], normal[n + 2])
      if (long > 0) for (let k = 0; k < 3; k++) normal[n + k] /= long
      else normal[n + 1] = 1
    }
  }

  /** Flat faces over shared points, each given anticlockwise from in front. */
  faces(finish: string, points: readonly Point[], faces: readonly (readonly number[])[], colour: string | readonly Tone[], metres?: readonly Spot[]) {
    const bag = this.bag(finish)
    const first = bag.position.length / 3
    const from = bag.index.length
    points.forEach((p, i) => this.point(bag, p, typeof colour === 'string' ? tone(colour) : colour[i], metres ? metres[i] : [p[0] + p[2], p[1]]))
    for (const [a, b, c] of faces) bag.index.push(first + a, first + b, first + c)
    this.settle(bag, first, from)
  }

  /** Four corners anticlockwise from outside, bottom left first. */
  quad(finish: string, a: Point, b: Point, c: Point, d: Point, colour: string | readonly Tone[], metres?: readonly Spot[]) {
    const away = (p: Point, q: Point) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    const level = Math.abs(a[1] - c[1]) < 1e-3 && Math.abs(a[1] - b[1]) < 1e-3
    const s = a[0] * 0.83 + a[2] * 0.71
    this.faces(finish, [a, b, c, d], [[0, 1, 2], [0, 2, 3]], colour, metres ?? (level ? [a, b, c, d].map(([u, , v]): Spot => [u, v]) : [[s, a[1]], [s + away(a, b), b[1]], [s + away(a, b), b[1] + away(b, c)], [s, a[1] + away(a, d)]]))
  }

  tri(finish: string, a: Point, b: Point, c: Point, colour: string) { this.faces(finish, [a, b, c], [[0, 1, 2]], colour) }

  box(finish: string, [x0, y0, z0]: Point, [x1, y1, z1]: Point, colour: string, skip = 'b') {
    const side = (a: Point, b: Point, c: Point, d: Point) => this.quad(finish, a, b, c, d, colour)
    side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    if (!skip.includes('t')) side([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    if (!skip.includes('b')) side([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }

  /** A net of points: rows upwards, and columns to the right as seen from in front. `loop` joins its last column to its first. */
  net(finish: string, rows: number, columns: number, at: (row: number, column: number) => Point, paint: Paint, { loop = false, metres }: { loop?: boolean; metres?(row: number, column: number): Spot } = {}) {
    const bag = this.bag(finish)
    const first = bag.position.length / 3
    const from = bag.index.length
    const plain = typeof paint === 'string' ? tone(paint) : null
    for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) {
      const p = at(i, j)
      this.point(bag, p, plain ?? (paint as (row: number, column: number) => Tone)(i, j), metres ? metres(i, j) : [p[0] + p[2], p[1]])
    }
    const n = (i: number, j: number) => first + i * columns + j % columns
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < (loop ? columns : columns - 1); j++) bag.index.push(n(i, j), n(i, j + 1), n(i + 1, j + 1), n(i, j), n(i + 1, j + 1), n(i + 1, j))
    this.settle(bag, first, from)
  }

  /** A turned thing about a spot. Where its line bends by more than some 45 degrees it has an edge. */
  lathe(finish: string, u: number, v: number, profile: readonly (readonly [radius: number, y: number])[], colour: string, sides = 12) {
    let start = 0
    for (let k = 1; k < profile.length; k++) {
      const [[r0, y0], [r1, y1], next] = [profile[k - 1], profile[k], profile[k + 1]]
      if (next) {
        const [a, b, c, d] = [r1 - r0, y1 - y0, next[0] - r1, next[1] - y1]
        if ((a * c + b * d) / (Math.hypot(a, b) * Math.hypot(c, d) || 1) > 0.7) continue
      }
      const run = profile.slice(start, k + 1)
      this.net(finish, run.length, sides, (i, j) => {
        const t = j / sides * Math.PI * 2
        return [u + Math.sin(t) * run[i][0], run[i][1], v + Math.cos(t) * run[i][0]]
      }, colour, { loop: true, metres: (i, j) => [j / sides * 6.283 * Math.max(0.4, run[i][0]), run[i][1]] })
      start = k
    }
  }

  /** A round limb along a line of points, with a radius at each, or two: wide and high. Closed at both ends. */
  limb(finish: string, line: readonly Point[], radii: readonly (number | readonly [number, number])[], paint: string, sides = 7) {
    const points = line.map((p) => new Vector3(...p))
    const last = points.length - 1
    const [way, side] = [new Vector3(), new Vector3()]
    const frames = points.map((p, i) => {
      way.copy(points[Math.min(last, i + 1)]).sub(points[Math.max(0, i - 1)]).normalize()
      if (!i) side.crossVectors(way, new Vector3(0, 1, 0))
      if (!i && side.lengthSq() < 0.02) side.set(1, 0, 0)
      side.addScaledVector(way, -side.dot(way)).normalize()
      return { p, side: side.clone(), up: new Vector3().crossVectors(side, way).normalize() }
    })
    this.net(finish, last + 3, sides, (i, j) => {
      const n = Math.min(last, Math.max(0, i - 1))
      const r = radii[Math.min(n, radii.length - 1)]
      const [wide, high] = typeof r === 'number' ? [r, r] : r
      const [t, end] = [j / sides * Math.PI * 2, i === 0 || i === last + 2 ? 0.01 : 1]
      return frames[n].p.clone().addScaledVector(frames[n].side, Math.cos(t) * wide * end).addScaledVector(frames[n].up, -Math.sin(t) * high * end).toArray()
    }, paint, { loop: true })
  }

  /** A moulding, or a whole wall, along an outline that runs clockwise as seen from above. */
  sweep(finish: string, outline: readonly Spot[], profile: Profile, colour: string, { closed = true, gaps, skip = [], dim }: Sweep = {}) {
    const rings = profile.map(([out]) => offset(outline, out, closed))
    const n = outline.length
    let run = 0
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n
      const long = Math.hypot(outline[j][0] - outline[i][0], outline[j][1] - outline[i][1])
      const gap = gaps?.get(i)
      if (!skip.includes(i)) for (let k = 1; k < profile.length; k++) {
        const [y0, y1] = [profile[k - 1][1], profile[k][1]]
        const piece = (from: number, to: number) => {
          const on = (ring: readonly Spot[], t: number, y: number): Point => [ring[i][0] + (ring[j][0] - ring[i][0]) * t, y, ring[i][1] + (ring[j][1] - ring[i][1]) * t]
          const [s0, s1] = [run + from * long, run + to * long]
          const up = Math.hypot(profile[k][0] - profile[k - 1][0], y1 - y0)
          this.faces(finish, [on(rings[k - 1], to, y0), on(rings[k - 1], from, y0), on(rings[k], from, y1), on(rings[k], to, y1)], [[0, 1, 2], [0, 2, 3]], dim ? [dim[k - 1], dim[k - 1], dim[k], dim[k]].map((by) => tone(colour, by)) : colour, [[-s1, y0], [-s0, y0], [-s0, y0 + up], [-s1, y0 + up]])
        }
        if (gap && Math.max(y0, y1) <= gap.top + 0.01) {
          piece(0, gap.from / long)
          piece(gap.to / long, 1)
        } else piece(0, 1)
      }
      run += long + 3.7 // so that no two sides are stained alike
    }
  }

  /** Fills a flat outline at a height, seen from above, or from below. */
  cap(finish: string, outline: readonly Spot[], y: number, colour: string, under = false) {
    const faces = ShapeUtils.triangulateShape(outline.map(([u, v]) => new Vector2(u, v)), []).map(([a, b, c]) => {
      const [p, q, r] = [outline[a], outline[b], outline[c]]
      const up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0
      return up !== under ? [a, b, c] : [a, c, b]
    })
    this.faces(finish, outline.map(([u, v]): Point => [u, y, v]), faces, colour, outline)
  }

  /** A plate standing before a wall, cut to an outline given as along the wall and up, with a hole through it if one is asked for. It has edges but no back. */
  plate(finish: string, W: Wall, outline: readonly Spot[], inner: number, outer: number, colour: string, { hole, edge = colour, inside = edge, open = false }: { hole?: readonly Spot[]; edge?: string; /** Of the hole's sides. */ inside?: string; /** Leaves out the face under its first and last points, and under the hole. */ open?: boolean } = {}) {
    const rings = hole ? [outline, hole] : [outline]
    const all = rings.flat()
    const faces = ShapeUtils.triangulateShape(outline.map(([s, y]) => new Vector2(s, y)), hole ? [hole.map(([s, y]) => new Vector2(s, y))] : []).map(([a, b, c]) => {
      const [p, q, r] = [all[a], all[b], all[c]]
      return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0 ? [a, b, c] : [a, c, b] // along a wall runs to the left as seen from in front
    })
    this.faces(finish, all.map(([s, y]) => W.at(s, y, outer)), faces, colour, all.map(([s, y]): Spot => [-s + W.spot(0)[0] * 1.7, y]))
    rings.forEach((ring, r) => {
      const area = ring.reduce((sum, [s, y], i) => sum + s * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y, 0)
      const line = (area > 0) === (r === 0) ? ring : [...ring].reverse()
      line.forEach(([s0, y0], i) => {
        const [s1, y1] = line[(i + 1) % line.length]
        if (open && Math.abs(y0 - y1) < 1e-3 && y0 <= Math.min(...ring.map(([, y]) => y)) + 1e-3) return
        this.quad(finish, W.at(s0, y0, inner), W.at(s0, y0, outer), W.at(s1, y1, outer), W.at(s1, y1, inner), r ? inside : edge)
      })
    })
  }

  /** A block standing out from a wall. */
  block(finish: string, W: Wall, s0: number, s1: number, y0: number, y1: number, inner: number, outer: number, colour: string) {
    this.plate(finish, W, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], inner, outer, colour)
  }

  private shapeFrom({ position, normal, color, metres, index }: Bag): Shape {
    return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), metres: values(metres, 2) }, index)
  }

  /** All of it in one shape, for what is set down many times. */
  shape(): Shape {
    const all: Bag = { position: [], normal: [], color: [], metres: [], index: [] }
    for (const bag of this.bags.values()) {
      const first = all.position.length / 3
      for (const key of ['position', 'normal', 'color', 'metres'] as const) for (const value of bag[key]) all[key].push(value)
      for (const n of bag.index) all.index.push(n + first)
    }
    return this.shapeFrom(all)
  }

  /** Hands over all of it, one shape for each group and finish. */
  setDown(to: Collector, about: Partial<Placing> = {}) {
    for (const [key, bag] of this.bags) {
      if (!bag.index.length) continue
      const [name, finish] = key.split('|')
      to.add(this.shapeFrom(bag), { name: `${name} ${finish}`, frame: 'building', finish, casts: true, receives: true, ...about })
    }
  }
}

/** The corners of a square, clockwise as seen from above. */
export const square = (half: number, deep = half, u = 0, v = 0): Spot[] => [[u - half, v - deep], [u + half, v - deep], [u + half, v + deep], [u - half, v + deep]]

/** The four walls of a square, each to be built upon by itself: north, east, south and west. */
export const walls = (half: number, deep = half, u = 0, v = 0): Wall[] => {
  const ring = square(half, deep, u, v)
  return ring.map((spot, i) => wall(spot, ring[(i + 1) % 4]))
}

/** A pointed arch over an opening, from its left foot round its point to its right foot: as along and up. */
export function pointed(s: number, half: number, foot: number, top: number, steps = 5): Spot[] {
  const spring = top - half * 1.5
  const side = Array.from({ length: steps + 1 }, (_, i): Spot => {
    const t = i / steps
    return [half * (1 - t ** 1.9), spring + (top - spring) * (1 - (1 - t) ** 1.35)]
  })
  return [[s - half, foot], ...side.map(([a, y]): Spot => [s - a, y]), ...side.slice(0, -1).reverse().map(([a, y]): Spot => [s + a, y]), [s + half, foot]]
}

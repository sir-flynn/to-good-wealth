import { Color, type Matrix4, Vector3 } from 'three'
import type { Collector } from '../../kit/parts'
import type { Point } from '../../kit/building/Faces'
import { shapeOf, type Shape, values } from '../../kit/shape'
import { noise, rough } from '../../kit/noise'

// Whatever here is carved, worn or alive is made of sheets: nets of points that share their corners, so that they are lit as round things are
// and take a third of the room that single faces do.

export type Tone = readonly [red: number, green: number, blue: number]
const tones = new Map<string, Tone>()
export function tone(hex: string, by = 1): Tone {
  let found = tones.get(hex)
  if (!found) {
    const { r, g, b } = new Color(hex)
    tones.set(hex, found = [r, g, b])
  }
  return by === 1 ? found : [found[0] * by, found[1] * by, found[2] * by]
}
export const between = (a: Tone, b: Tone, t: number): Tone => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

interface Bag { position: number[]; normal: number[]; color: number[]; index: number[] }
interface Net { /** Its last column meets its first. */ loop?: boolean; skip?(row: number, column: number): boolean }
type Paint = Tone | ((row: number, column: number, at: Point) => Tone)
const V = new Vector3()

export class Sheets {
  group = 'stone'
  /** Sets down whatever comes next somewhere else. */
  placed: Matrix4 | null = null
  private readonly bags = new Map<string, Bag>()

  private bag(finish: string): Bag {
    const key = `${this.group}|${finish}`
    let bag = this.bags.get(key)
    if (!bag) this.bags.set(key, bag = { position: [], normal: [], color: [], index: [] })
    return bag
  }

  /** A net of points: rows upwards, and columns to the right as seen from in front. */
  net(finish: string, rows: number, columns: number, at: (row: number, column: number) => Point, paint: Paint, { loop = false, skip }: Net = {}) {
    const bag = this.bag(finish)
    const first = bag.position.length / 3
    for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) {
      const p = at(i, j)
      V.set(...p)
      if (this.placed) V.applyMatrix4(this.placed)
      bag.position.push(V.x, V.y, V.z)
      bag.normal.push(0, 0, 0)
      bag.color.push(...(typeof paint === 'function' ? paint(i, j, p) : paint))
    }
    const { position, normal, index } = bag
    const face = (a: number, b: number, c: number) => {
      const [ax, ay, az] = [position[a * 3], position[a * 3 + 1], position[a * 3 + 2]]
      const [bx, by, bz] = [position[b * 3] - ax, position[b * 3 + 1] - ay, position[b * 3 + 2] - az]
      const [cx, cy, cz] = [position[c * 3] - ax, position[c * 3 + 1] - ay, position[c * 3 + 2] - az]
      const n = [by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx]
      if (Math.hypot(...n) < 1e-9) return
      index.push(a, b, c)
      for (const corner of [a, b, c]) for (let k = 0; k < 3; k++) normal[corner * 3 + k] += n[k]
    }
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < (loop ? columns : columns - 1); j++) {
      if (skip?.(i, j)) continue
      const next = (j + 1) % columns
      const [a, b, c, d] = [first + i * columns + j, first + i * columns + next, first + (i + 1) * columns + next, first + (i + 1) * columns + j]
      face(a, b, c)
      face(a, c, d)
    }
    for (let n = first * 3; n < normal.length; n += 3) {
      const long = Math.hypot(normal[n], normal[n + 1], normal[n + 2])
      if (long) for (let k = 0; k < 3; k++) normal[n + k] /= long
      else normal[n + 1] = 1
    }
  }

  /** A turned thing. Its edges are sharp where the line of it turns by more than some 40 degrees, and it may go only part of the way round: 0 is towards v. */
  turned(finish: string, u: number, v: number, profile: readonly (readonly [radius: number, y: number])[], paint: Paint, sides = 16, from = 0, to = Math.PI * 2) {
    const loop = to - from > 6.28
    const columns = loop ? sides : sides + 1
    let start = 0
    for (let k = 1; k < profile.length; k++) {
      const next = profile[k + 1]
      const [[r0, y0], [r1, y1]] = [profile[k - 1], profile[k]]
      if (next) {
        const [a, b] = [[r1 - r0, y1 - y0], [next[0] - r1, next[1] - y1]]
        if ((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1) > 0.76) continue
      }
      const run = profile.slice(start, k + 1)
      this.net(finish, run.length, columns, (i, j) => {
        const t = from + (to - from) * j / sides
        return [u + Math.sin(t) * run[i][0], run[i][1], v + Math.cos(t) * run[i][0]]
      }, paint, { loop })
      start = k
    }
  }

  /** A round limb along a line of points, as wide and as high at each as its radii say, closed at both ends. */
  limb(finish: string, line: readonly Point[], radii: readonly (number | readonly [wide: number, high: number])[], paint: Paint, sides = 8) {
    const points = line.map((p) => new Vector3(...p))
    const last = points.length - 1
    const [way, side] = [new Vector3(), new Vector3()]
    const frames = points.map((p, i) => {
      way.copy(points[Math.min(last, i + 1)]).sub(points[Math.max(0, i - 1)]).normalize()
      if (!i) side.crossVectors(way, new Vector3(0, 1, 0))
      if (!i && side.lengthSq() < 0.02) side.set(0, 0, 1)
      side.addScaledVector(way, -side.dot(way)).normalize() // carried along, so that it never twists where a limb stands upright
      return { p, side: side.clone(), up: new Vector3().crossVectors(side, way).normalize() }
    })
    const rows = last + 3
    this.net(finish, rows, sides, (i, j) => {
      const n = Math.min(last, Math.max(0, i - 1))
      const { p, side: s, up: h } = frames[n]
      const r = radii[Math.min(n, radii.length - 1)]
      const [wide, high] = typeof r === 'number' ? [r, r] : r
      const [t, end] = [j / sides * Math.PI * 2, i === 0 || i === rows - 1 ? 0.02 : 1]
      const [a, b] = [Math.cos(t) * wide * end, -Math.sin(t) * high * end]
      return [p.x + s.x * a + h.x * b, p.y + s.y * a + h.y * b, p.z + s.z * a + h.z * b]
    }, paint, { loop: true })
  }

  /** A worn lump: an egg of three radii. */
  lump(finish: string, [u, y, v]: Point, [ru, ry, rv]: Point, paint: Paint, sides = 8, turn = 0) {
    const rows = Math.max(4, Math.round(sides * 0.7))
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    this.net(finish, rows, sides, (i, j) => {
      const [t, h] = [j / sides * Math.PI * 2, (i / (rows - 1) - 0.5) * Math.PI]
      const [a, b] = [Math.sin(t) * Math.cos(h) * ru, Math.cos(t) * Math.cos(h) * rv]
      return [u + a * c + b * s, y + Math.sin(h) * ry, v - a * s + b * c]
    }, paint, { loop: true })
  }

  /** A stone as it broke from the cliff: an egg with a few flat faces struck off it. */
  boulder(finish: string, [u, y, v]: Point, [ru, ry, rv]: Point, seed: number, paint: Paint, sides = 9) {
    const rows = Math.max(5, Math.round(sides * 0.7))
    const cuts = Array.from({ length: 11 }, (_, n) => {
      const [t, h] = [n * 2.4 + noise(n, seed, 1) * 1.4, (noise(n, seed, 2) - 0.45) * 2.6]
      return [Math.sin(t) * Math.cos(h), Math.sin(h), Math.cos(t) * Math.cos(h), 0.6 + noise(n, seed, 3) * 0.28]
    })
    this.net(finish, rows, sides, (i, j) => {
      const [t, h] = [j / sides * Math.PI * 2 + seed, (i / (rows - 1) - 0.5) * Math.PI]
      const [a, b, c] = [Math.sin(t) * Math.cos(h), Math.sin(h), Math.cos(t) * Math.cos(h)]
      const by = cuts.reduce((least, [p, q, r, far]) => Math.min(least, far / Math.max(0.05, a * p + b * q + c * r)), 1.05) * (1 + rough(a * 2 + seed * 7, b * 2, c * 2, 2) * 0.24)
      return [u + a * ru * by, y + b * ry * by, v + c * rv * by]
    }, paint, { loop: true })
  }

  /** All of it as one shape, for what is set down many times. */
  shape(): Shape {
    const all: Bag = { position: [], normal: [], color: [], index: [] }
    for (const { position, normal, color, index } of this.bags.values()) {
      const first = all.position.length / 3
      all.index = all.index.concat(index.map((n) => n + first))
      all.position = all.position.concat(position)
      all.normal = all.normal.concat(normal)
      all.color = all.color.concat(color)
    }
    return shapeOf({ position: values(all.position, 3), normal: values(all.normal, 3), color: values(all.color, 3) }, all.index)
  }

  /** Hands all of it over. `light` may darken each point for where it lies. */
  setDown(to: Collector, light?: (at: Point, facing: Point) => number) {
    for (const [key, { position, normal, color, index }] of this.bags) {
      if (!index.length) continue
      const [name, finish] = key.split('|')
      if (light) darken(position, normal, color, light)
      to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) }, index), { name, frame: 'building', finish, casts: finish !== 'dust', receives: finish !== 'dust' })
    }
  }
}

export function darken(position: ArrayLike<number>, normal: ArrayLike<number>, color: { [n: number]: number }, light: (at: Point, facing: Point) => number) {
  for (let n = 0; n < position.length; n += 3) {
    const by = light([position[n], position[n + 1], position[n + 2]], [normal[n], normal[n + 1], normal[n + 2]])
    for (let k = 0; k < 3; k++) color[n + k] *= by
  }
}

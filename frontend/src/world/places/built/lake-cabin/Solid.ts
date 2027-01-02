import { Color, Matrix4, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import { type Shape, shapeOf, values } from '../../kit/shape'

/** A colour, or what says it for a place on the skin: how far along, and how far round, both 0 to 1. */
export type Tone = string | ((along: number, round: number) => string)
/** One ring of a skin that is stretched over rings: its middle, half its width and half its height. */
export type Ring = readonly [x: number, y: number, z: number, wide: number, high: number]

class Bag { position: number[] = []; normal: number[] = []; color: number[] = []; metres: number[] = []; index: number[] = [] }
const colours = new Map<string, Color>()
const rgb = (hex: string) => colours.get(hex) ?? colours.set(hex, new Color(hex)).get(hex)!
const [A, B, N] = [new Vector3(), new Vector3(), new Vector3()]
/** What the finish of wood takes for a sawn end: its rings are counted from here. */
export const SAWN = 100

/** Round and bent things whose faces share their corners: logs, hulls, limbs, cushions. Metres; everything goes through `frame`. */
export class Solid {
  private readonly bags = new Map<string, Bag>()
  private frame = new Matrix4()
  constructor(/** How many sides a round thing has, and more or fewer by its size. */ readonly sides: number) {}

  private bag(finish: string) {
    return this.bags.get(finish) ?? this.bags.set(finish, new Bag()).get(finish)!
  }

  /** Whatever is made meanwhile is set down by this. */
  within(frame: Matrix4, make: () => void) {
    const before = this.frame
    this.frame = before.clone().multiply(frame)
    make()
    this.frame = before
  }

  /** Sets things down at a spot, turned about the upright, then tipped forward, then leant to a side. Degrees. */
  at([x, y, z]: Point, turn: number, make: () => void, tip = 0, lean = 0) {
    const RAD = Math.PI / 180
    this.within(new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(turn * RAD)).multiply(new Matrix4().makeRotationX(tip * RAD)).multiply(new Matrix4().makeRotationZ(lean * RAD)), make)
  }

  /** A skin over rows of points, smooth all over. `metres` says where a point lies on it. Seen from outside each row runs anticlockwise about the way from the first row to the last. */
  skin(finish: string, rows: readonly (readonly Point[])[], tone: Tone, { closed = true, metres }: { closed?: boolean; metres?: (row: number, n: number) => readonly [number, number] } = {}) {
    const bag = this.bag(finish)
    const [n, from] = [rows[0].length, bag.position.length / 3]
    const around = closed ? n + 1 : n
    const points = rows.map((row) => row.map(([x, y, z]) => new Vector3(x, y, z).applyMatrix4(this.frame)))
    const facing = rows.map((row) => row.map(() => new Vector3()))
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < around; j++) {
      const k = (j + 1) % n
      for (const [[a, p], [b, q], [c, r]] of [[[i, j], [i, k], [i + 1, k]], [[i, j], [i + 1, k], [i + 1, j]]]) {
        N.crossVectors(A.subVectors(points[b][q], points[a][p]), B.subVectors(points[c][r], points[a][p]))
        for (const [s, t] of [[a, p], [b, q], [c, r]]) facing[s][t].add(N)
      }
    }
    let run = 0
    rows.forEach((row, i) => {
      if (i) run += points[i][0].distanceTo(points[i - 1][0])
      let round = 0
      for (let j = 0; j < around; j++) {
        const k = j % n
        if (j) round += points[i][k].distanceTo(points[i][(j - 1) % n])
        const [x, y, z] = row[k]
        const p = A.set(x, y, z).applyMatrix4(this.frame)
        bag.position.push(p.x, p.y, p.z)
        N.copy(facing[i][k]).normalize()
        bag.normal.push(N.x, N.y, N.z)
        const { r, g, b } = rgb(typeof tone === 'string' ? tone : tone(i / (rows.length - 1), j / (around - 1)))
        bag.color.push(r, g, b)
        bag.metres.push(...(metres ? metres(i, j) : [run, round]))
      }
    })
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < around; j++) {
      const [a, b] = [from + i * around + j, from + (i + 1) * around + j]
      bag.index.push(a, a + 1, b + 1, a, b + 1, b)
    }
  }

  /** A flat face with any number of corners, anticlockwise seen from its front. */
  flat(finish: string, corners: readonly Point[], colour: string, metres?: readonly (readonly [number, number])[]) {
    const bag = this.bag(finish)
    const from = bag.position.length / 3
    const points = corners.map(([x, y, z]) => new Vector3(x, y, z).applyMatrix4(this.frame))
    N.set(0, 0, 0)
    for (let i = 1; i + 1 < points.length; i++) N.add(new Vector3().crossVectors(A.subVectors(points[i], points[0]), B.subVectors(points[i + 1], points[0])))
    N.normalize()
    const along = new Vector3().subVectors(points[1], points[0]).normalize()
    const up = new Vector3().crossVectors(N, along)
    const { r, g, b } = rgb(colour)
    points.forEach((p, i) => {
      bag.position.push(p.x, p.y, p.z)
      bag.normal.push(N.x, N.y, N.z)
      bag.color.push(r, g, b)
      A.subVectors(p, points[0])
      bag.metres.push(...(metres ? metres[i] : [A.dot(along) + points[0].x + points[0].z, A.dot(up) + points[0].y]))
    })
    for (let i = 1; i + 1 < points.length; i++) bag.index.push(from, from + i, from + i + 1)
  }

  /** A round bar along a line of points, with its ends closed unless told otherwise. */
  bar(finish: string, line: readonly Point[], radius: number | readonly number[], colour: Tone, { sides = this.sides, ends = typeof colour === 'string' ? colour : '', sawn = false }: { sides?: number; ends?: string; sawn?: boolean } = {}) {
    const at = (i: number) => new Vector3(...line[i])
    const thick = (i: number) => (typeof radius === 'number' ? radius : radius[i])
    const way = (i: number) => at(Math.min(line.length - 1, i + 1)).sub(at(Math.max(0, i - 1))).normalize()
    const side = Math.abs(way(0).y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
    const rings = line.map((_, i) => {
      const [w, c] = [way(i), at(i)]
      const x = side.clone().addScaledVector(w, -side.dot(w)).normalize()
      const y = new Vector3().crossVectors(w, x)
      return Array.from({ length: sides }, (_, j): Point => {
        const a = j / sides * Math.PI * 2
        return c.clone().addScaledVector(x, Math.cos(a) * thick(i)).addScaledVector(y, Math.sin(a) * thick(i)).toArray()
      })
    })
    this.skin(finish, rings, colour)
    if (!ends) return
    const rounds = (i: number, back: boolean) => rings[i].map((_, j): [number, number] => {
      const a = (back ? -j : j) / sides * Math.PI * 2
      return sawn ? [Math.cos(a) * thick(i), SAWN + Math.sin(a) * thick(i)] : [Math.cos(a) * thick(i), Math.sin(a) * thick(i)]
    })
    const last = line.length - 1
    if (thick(0) > 0.004) this.flat(finish, [...rings[0]].reverse(), ends, rounds(0, true))
    if (thick(last) > 0.004) this.flat(finish, rings[last], ends, rounds(last, false))
  }

  /** A skin over rings that stand across z, from the first to the last. `square` is 2 for an oval, and more for a box with round corners. */
  loft(finish: string, rings: readonly Ring[], colour: Tone, { sides = this.sides, square = 2, ends = true }: { sides?: number; square?: number; ends?: boolean } = {}) {
    const back = rings[0][2] > rings[rings.length - 1][2]
    const shaped = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / square)
    const rows = (back ? [...rings].reverse() : rings).map(([x, y, z, wide, high]) => Array.from({ length: sides }, (_, j): Point => {
      const a = j / sides * Math.PI * 2
      return [x + shaped(Math.cos(a)) * wide, y + shaped(Math.sin(a)) * high, z]
    }))
    const tone: Tone = typeof colour === 'string' || !back ? colour : (along, round) => colour(1 - along, round)
    this.skin(finish, rows, tone)
    if (!ends) return
    const say = (along: number) => (typeof tone === 'string' ? tone : tone(along, 0.25))
    this.flat(finish, [...rows[0]].reverse(), say(0))
    this.flat(finish, rows[rows.length - 1], say(1))
  }

  /** A box about a middle. */
  box(finish: string, [x, y, z]: Point, [w, h, d]: Point, colour: string, skip = '') {
    const [a, b, c, e, f, g] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2]
    // the grain runs along the longest side
    const face = (corners: readonly Point[], s: number, t: number) => this.flat(finish, corners, colour, s >= t ? [[x, y], [x + s, y], [x + s, y + t], [x, y + t]] : [[x, y], [x, y + s], [x + t, y + s], [x + t, y]])
    if (!skip.includes('f')) face([[a, c, g], [b, c, g], [b, e, g], [a, e, g]], w, h)
    if (!skip.includes('k')) face([[b, c, f], [a, c, f], [a, e, f], [b, e, f]], w, h)
    face([[b, c, g], [b, c, f], [b, e, f], [b, e, g]], d, h)
    face([[a, c, f], [a, c, g], [a, e, g], [a, e, f]], d, h)
    if (!skip.includes('t')) face([[a, e, g], [b, e, g], [b, e, f], [a, e, f]], w, d)
    if (!skip.includes('b')) face([[a, c, f], [b, c, f], [b, c, g], [a, c, g]], w, d)
  }

  /** A ball, or an egg. */
  ball(finish: string, [x, y, z]: Point, [w, h, d]: Point, colour: Tone, sides = this.sides) {
    const rows = Math.max(3, Math.round(sides * 0.6))
    this.skin(finish, Array.from({ length: rows + 1 }, (_, i) => {
      const t = Math.PI * (1 - i / rows) * 0.998 + 0.003
      return Array.from({ length: sides }, (_, j): Point => {
        const a = j / sides * Math.PI * 2
        return [x + Math.sin(t) * Math.sin(a) * w, y + Math.cos(t) * h, z + Math.sin(t) * Math.cos(a) * d]
      })
    }), colour)
  }

  /** Everything made so far, a shape for each finish. */
  raise(): { finish: string; shape: Shape }[] {
    return [...this.bags].map(([finish, { position, normal, color, metres, index }]) => ({
      finish, shape: shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), metres: values(metres, 2) }, index),
    }))
  }
}

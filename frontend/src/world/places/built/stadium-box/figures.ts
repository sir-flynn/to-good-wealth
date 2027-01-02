import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import { shapeOf, type Shape, values } from '../../kit/shape'

// People made of soft tubes: a body, arms and legs that bend where they should, a head with hair or a cap. Nobody in particular.

type Ring = readonly Point[]
const add = (a: Point, b: Point, by = 1): Point => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by]
const less = (a: Point, b: Point) => add(a, b, -1)
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a: Point): Point => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const mix = (a: Point, b: Point, t: number): Point => add(a, less(b, a), t)

/** Soft things gathered into one shape with colours at its corners. */
export class Soft {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly color: number[] = []
  private readonly index: number[] = []
  /** Everything after this is moved and turned so. */
  place: { at: Point; turn: number; size: number } = { at: [0, 0, 0], turn: 0, size: 1 }

  private corner(p: Point, n: Point, colour: readonly number[]) {
    const { at, turn, size } = this.place
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    this.position.push(at[0] + (p[0] * c + p[2] * s) * size, at[1] + p[1] * size, at[2] + (p[2] * c - p[0] * s) * size)
    this.normal.push(n[0] * c + n[2] * s, n[1], n[2] * c - n[0] * s)
    this.color.push(...colour)
    return this.position.length / 3 - 1
  }

  /** A skin over rings that all have as many points, lit as one smooth thing and closed at both ends. Rings run anticlockwise seen from the end that comes last. */
  skin(rings: readonly Ring[], hex: string, { ends = true } = {}) {
    const colour = new Color(hex).toArray()
    const n = rings[0].length
    const middles = rings.map((ring): Point => { const sum = ring.reduce((all, p) => add(all, p), [0, 0, 0] as Point); return [sum[0] / n, sum[1] / n, sum[2] / n] })
    const facing = (i: number, j: number): Point => {
      const around = less(rings[i][(j + 1) % n], rings[i][(j + n - 1) % n])
      const up = less(rings[Math.min(rings.length - 1, i + 1)][j], rings[Math.max(0, i - 1)][j])
      const out = unit(cross(around, up))
      return dot(out, less(rings[i][j], middles[i])) < 0 && Math.hypot(...up) < 1e-6 ? unit(less(rings[i][j], middles[i])) : out
    }
    const normals = rings.map((ring, i) => ring.map((_, j) => facing(i, j)))
    const from = rings.map((ring, i) => ring.map((p, j) => this.corner(p, normals[i][j], colour))[0])
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < n; j++) {
      const k = (j + 1) % n
      this.index.push(from[i - 1] + j, from[i - 1] + k, from[i] + k, from[i - 1] + j, from[i] + k, from[i] + j)
    }
    if (!ends) return
    for (const [i, way] of [[0, -1], [rings.length - 1, 1]]) {
      const along = unit(less(middles[i], middles[i === 0 ? 1 : i - 1]))
      const middle = this.corner(middles[i], along, colour)
      const rim = rings[i].map((p, j) => this.corner(p, unit(add(normals[i][j], along)), colour))
      for (let j = 0; j < n; j++) this.index.push(middle, ...(way > 0 ? [rim[j], rim[(j + 1) % n]] : [rim[(j + 1) % n], rim[j]]))
    }
  }

  /** A plain box, as light as it can be. */
  block([x0, y0, z0]: Point, [x1, y1, z1]: Point, hex: string) {
    const colour = new Color(hex).toArray()
    for (const [n, ...corners] of [[[0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[0, 0, -1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [[1, 0, 0], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[-1, 0, 0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]] as Point[][]) {
      const [a, b, c, d] = corners.map((corner) => this.corner(corner, n, colour))
      this.index.push(a, b, c, a, c, d)
    }
  }

  /** A tube along a line of points, each with its own radius; `flat` squeezes it from front to back. */
  tube(line: readonly Point[], radii: readonly number[], hex: string, sides = 8, flat = 1) {
    let aside: Point = [1, 0, 0]
    this.skin(line.map((at, i) => {
      const way = unit(less(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)]))
      if (Math.abs(dot(aside, way)) > 0.94) aside = [0, 0, 1]
      const u = unit(add(aside, way, -dot(aside, way)))
      const v = cross(way, u)
      aside = u
      return Array.from({ length: sides }, (_, j) => {
        const t = j / sides * Math.PI * 2
        return add(add(at, u, Math.cos(t) * radii[i]), v, Math.sin(t) * radii[i] * flat)
      })
    }), hex, { ends: sides > 4 }) // the thinnest end within something else
  }

  /** An egg, or as much of it as lies between two heights, from -1 to 1. */
  egg(at: Point, [x, y, z]: Point, hex: string, sides = 10, rows = 6, from = -1, to = 1, lean = 0) {
    const [c, s] = [Math.cos(lean), Math.sin(lean)]
    this.skin(Array.from({ length: rows + 1 }, (_, i) => {
      const a = Math.asin(from) + (Math.asin(to) - Math.asin(from)) * i / rows
      return Array.from({ length: sides }, (_, j): Point => {
        const t = -j / sides * Math.PI * 2
        const r = Math.max(0.02, Math.cos(a))
        const [p, q, w] = [Math.cos(t) * r * x, Math.sin(a) * y, Math.sin(t) * r * z]
        return [at[0] + p, at[1] + q * c - w * s, at[2] + w * c + q * s]
      })
    }), hex)
  }

  /** A cushion: a box with its edges rounded off. `lean` pushes its top back. */
  cushion([x0, y0, z0]: Point, [x1, y1, z1]: Point, round: number, hex: string, fine = true, lean = 0) {
    const steps = fine ? 3 : 1
    const ring = (inset: number, y: number) => {
      const r = Math.max(0.004, round * 1.25 - inset)
      const [a0, a1, b0, b1] = [x0 + inset + r, x1 - inset - r, z0 + inset + r, z1 - inset - r]
      const corners: [number, number][] = [[a1, b0], [a0, b0], [a0, b1], [a1, b1]]
      return corners.flatMap(([cx, cz], from) => Array.from({ length: steps + 1 }, (_, i): Point => {
        const t = (from + i / steps) * Math.PI / 2
        return [cx + Math.cos(t) * r, y, cz - Math.sin(t) * r + (y - y0) * lean]
      }))
    }
    const curve = Array.from({ length: steps + 1 }, (_, i) => i / steps * Math.PI / 2)
    this.skin([...curve.map((t) => ring(round * (1 - Math.sin(t)), y0 + round * (1 - Math.cos(t)))), ...curve.map((t) => ring(round * (1 - Math.cos(t)), y1 - round * (1 - Math.sin(t))))], hex)
  }

  shape(): Shape { return shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3) }, this.index) }
}

/** The bend of an elbow or a knee: between two ends, with each half so long, towards a hint. */
function bend(from: Point, to: Point, half: number, hint: Point): Point {
  const line = less(to, from)
  const long = Math.min(Math.hypot(...line), half * 1.99)
  const way = unit(line)
  const aside = unit(add(hint, way, -dot(hint, way)))
  return add(add(from, way, long / 2), aside, Math.sqrt(Math.max(0, half * half - long * long / 4)))
}

export interface Dress { top: string; legs: string; skin: string; hair: string; sleeves?: string; shoes?: string; /** A flat cap, in its colour. */ cap?: string; /** A coat hangs over the hips, and a player's shirt does not. */ coat?: boolean; shorts?: string; socks?: string; scarf?: readonly [string, string]; /** Hair to the shoulders. */ long?: boolean; grey?: boolean }
export interface Posed {
  /** The middle of the hips, how far the back leans forward, in radians, and aside. */
  hips?: Point; lean?: number; aside?: number
  /** Where the hands and the feet are, left and right, and which way elbows point. */
  hands?: readonly [Point, Point]; feet?: readonly [Point, Point]; elbows?: readonly [Point, Point]
  /** Degrees the head is turned aside and tipped back. */
  look?: readonly [number, number]
}

/** Somebody 1.76 m tall who faces the south, v. `sides` is how round they are. */
export function person(s: Soft, { top, legs, skin, hair, sleeves = top, shoes = '#1c1a1a', cap, coat = true, shorts, socks, scarf, long }: Dress, { hips = [0, 0.95, 0], lean = 0.04, aside = 0, hands = [[-0.27, 0.86, 0.08], [0.27, 0.86, 0.08]], feet = [[-0.11, 0.07, 0.03], [0.11, 0.07, -0.02]], elbows = [[-0.4, 0, -1], [0.4, 0, -1]], look = [0, 0] }: Posed, sides = 12) {
  const few = sides < 8
  const limb = Math.min(8, sides - 2)
  const up: Point = unit([Math.sin(aside), Math.cos(lean), Math.sin(lean)])
  const fore = unit(cross([1, 0, 0], up))
  const right = cross(up, fore)
  /** A spot of the body: to its own side, up its back and forward. */
  const on = (x: number, y: number, z: number): Point => add(add(add(hips, right, x), up, y), fore, z)
  const slice = (y: number, wide: number, deep: number, z = 0): Ring => Array.from({ length: sides }, (_, i) => {
    const t = -i / sides * Math.PI * 2
    const [c, n] = [Math.cos(t), Math.sin(t)]
    return on(Math.sign(c) * Math.abs(c) ** 0.8 * wide, y, z + Math.sign(n) * Math.abs(n) ** 0.9 * deep)
  })
  const torso = few ? [slice(0.02, 0.165, 0.12), slice(0.38, 0.19, 0.125), slice(0.5, 0.11, 0.08)] : [slice(0.02, 0.165, 0.12), slice(0.14, 0.158, 0.113), slice(0.3, 0.178, 0.125, 0.01), slice(0.41, 0.192, 0.122), slice(0.475, 0.17, 0.1, -0.01), slice(0.52, 0.1, 0.075, -0.01), slice(0.545, 0.058, 0.058)]
  s.skin(coat ? [slice(-0.2, 0.215, 0.18), slice(-0.06, 0.2, 0.16), ...torso] : [slice(-0.03, 0.17, 0.125), ...torso], top)
  for (const side of [0, 1] as const) {
    const way = side ? 1 : -1
    const shoulder = on(way * 0.178, 0.435, 0)
    const hand = hands[side]
    const elbow = bend(shoulder, hand, 0.285, elbows[side])
    s.tube(few ? [shoulder, elbow, hand] : [on(way * 0.12, 0.45, 0), shoulder, mix(shoulder, elbow, 0.5), mix(shoulder, elbow, 0.92), mix(elbow, hand, 0.1), mix(elbow, hand, 0.9)], few ? [0.062, 0.05, 0.04] : [0.05, 0.072, 0.06, 0.052, 0.05, 0.037], sleeves, few ? 4 : limb)
    if (sides === 6) s.tube([add(hand, unit(less(hand, elbow)), -0.02), add(hand, unit(less(hand, elbow)), 0.07), add(hand, unit(less(hand, elbow)), 0.15)], [0.03, 0.046, 0.022], skin, 4, 0.6)
    if (!few) s.egg(add(hand, unit(less(hand, elbow)), 0.045), [0.042, 0.055, 0.034], skin, 7, 4)
    const hip = add(add(hips, right, way * 0.088), [0, coat ? -0.05 : 0, 0])
    const foot = feet[side]
    const knee = bend(hip, foot, 0.445, [way * 0.12, 0.1, 1])
    if (few) s.tube([hip, knee, foot], [0.09, 0.058, 0.042], shorts ? skin : legs, 4)
    else s.tube([hip, mix(hip, knee, 0.5), mix(hip, knee, 0.95), mix(knee, foot, 0.15), mix(knee, foot, 0.5), foot], [coat ? 0.078 : 0.095, 0.082, 0.064, 0.06, 0.055, 0.044], shorts ? skin : legs, limb)
    if (shorts) s.tube([add(hip, [0, 0.03, 0]), mix(hip, knee, 0.72)], [0.108, 0.104], shorts, few ? 4 : limb)
    if (socks && sides > 4) s.tube(few ? [mix(knee, foot, 0.2), foot] : [mix(knee, foot, 0.2), mix(knee, foot, 0.5), foot], few ? [0.064, 0.055] : [0.058, 0.062, 0.047], socks, few ? 4 : limb)
    if (!few) s.egg(add(foot, [way * 0.01, -0.03, 0.07]), [0.048, 0.042, 0.135], shoes, 8, 4)
  }
  // the head, turned and tipped about the top of the neck
  const neck = on(0, 0.55, 0.005)
  const [round, tip] = [look[0] * Math.PI / 180, look[1] * Math.PI / 180]
  const turned = (p: Point): Point => {
    const [y, z] = [p[1] * Math.cos(tip) + p[2] * Math.sin(tip), p[2] * Math.cos(tip) - p[1] * Math.sin(tip)]
    return add(neck, [p[0] * Math.cos(round) + z * Math.sin(round), y, z * Math.cos(round) - p[0] * Math.sin(round)])
  }
  const round_ = sides < 5 ? 4 : few ? 6 : sides
  s.tube([on(0, few ? 0.46 : 0.5, -0.005), turned([0, 0.07, 0.01])], [0.06, 0.055], skin, few ? 4 : 8)
  const level = (y: number, wide: number, deep: number, z: number): Ring => Array.from({ length: round_ }, (_, i) => {
    const t = -i / round_ * Math.PI * 2
    return turned([Math.cos(t) * wide, y, z + Math.sin(t) * deep])
  })
  s.skin(few ? [level(0.03, 0.04, 0.05, 0.03), level(0.13, 0.074, 0.09, 0.01), level(0.22, 0.06, 0.075, 0)] : [level(0.02, 0.03, 0.035, 0.055), level(0.05, 0.053, 0.066, 0.035), level(0.1, 0.07, 0.088, 0.016), level(0.155, 0.076, 0.097, 0.008), level(0.21, 0.07, 0.09, 0), level(0.245, 0.04, 0.055, -0.005)], skin)
  // hair covers the back of the head and its crown, and leaves the face
  const shell = (y: number, wide: number, deep: number, z: number) => level(y, wide, deep, z)
  s.skin(few ? [shell(0.05, 0.056, 0.05, -0.038), shell(0.13, 0.086, 0.088, -0.022), shell(0.21, 0.082, 0.094, -0.01), shell(0.255, 0.05, 0.058, -0.008)]
    : [shell(long ? -0.06 : 0.055, long ? 0.075 : 0.05, long ? 0.05 : 0.05, long ? -0.06 : -0.045), shell(0.1, 0.074, 0.072, -0.03), shell(0.16, 0.084, 0.088, -0.022), shell(0.205, 0.083, 0.1, -0.008), shell(0.245, 0.064, 0.08, -0.008), shell(0.267, 0.028, 0.035, -0.01)], hair)
  if (!few) for (const way of [-1, 1]) s.egg(turned([way * 0.08, 0.125, -0.002]), [0.012, 0.03, 0.02], skin, 5, 3)
  if (!few) { // a face, which is seen from the pitch
    s.egg(turned([0, 0.115, 0.1]), [0.013, 0.024, 0.016], skin, 6, 3)
    for (const way of [-1, 1]) {
      s.egg(turned([way * 0.03, 0.14, 0.088]), [0.011, 0.008, 0.01], '#1d1613', 6, 3)
      s.egg(turned([way * 0.031, 0.161, 0.089]), [0.018, 0.005, 0.008], hair, 5, 2)
    }
    s.egg(turned([0, 0.073, 0.087]), [0.022, 0.008, 0.01], '#7c3b34', 6, 3)
  }
  if (cap) {
    s.skin([level(0.182, 0.088, 0.108, 0.002), level(0.2, 0.108, 0.13, 0.012), level(0.235, 0.104, 0.128, 0.012), level(0.262, 0.062, 0.08, 0.004), level(0.27, 0.02, 0.025, 0)], cap)
    s.skin([level(0.178, 0.07, 0.075, 0.09), level(0.19, 0.074, 0.08, 0.088)], cap)
  }
  if (scarf) {
    const loop = Array.from({ length: 11 }, (_, i): Point => { const t = i / 10 * Math.PI * 2; return on(Math.sin(t) * 0.088, 0.515 + Math.cos(t) * -0.012, Math.cos(t) * -0.083) })
    loop.slice(1).forEach((to, i) => s.tube([loop[i], to], [0.036, 0.036], scarf[i % 2], sides > 8 ? 6 : 4))
    for (const way of [-1, 1]) for (let i = 0; i < 5; i++) s.tube([on(way * 0.06, 0.5 - i * 0.075, 0.125), on(way * 0.062, 0.425 - i * 0.075, 0.135)], [0.045, 0.045], scarf[i % 2], sides > 8 ? 6 : 4, 0.35)
  }
}

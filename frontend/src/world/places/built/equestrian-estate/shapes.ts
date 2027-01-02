import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Random } from '../../kit/random'
import { shade } from './tones'

const sum = (...all: Point[]): Point => all.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]])
const times = ([x, y, z]: Point, by: number): Point => [x * by, y * by, z * by]
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Point): Point => times(a, 1 / (Math.hypot(...a) || 1))

/** A straight piece from one point to another, so wide and so high: a rail, a pole, a coping. `up` says which way its height goes. */
export function bar(k: Kit, finish: string, a: Point, b: Point, wide: number, high: number, colour: string, up: Point = [0, 1, 0], ends = true) {
  const way = unit(sum(b, times(a, -1)))
  const side = times(unit(cross(way, up)), wide / 2)
  const top = times(unit(cross(side, way)), high / 2)
  const at = (p: Point, s: number, t: number) => sum(p, times(side, s), times(top, t))
  for (const [s0, t0, s1, t1] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) k.quad(finish, at(a, s0, t0), at(b, s0, t0), at(b, s1, t1), at(a, s1, t1), colour)
  if (!ends) return
  k.quad(finish, at(a, -1, -1), at(a, 1, -1), at(a, 1, 1), at(a, -1, 1), colour)
  k.quad(finish, at(b, 1, -1), at(b, -1, -1), at(b, -1, 1), at(b, 1, 1), colour)
}

/** A round pole between two points. */
export function pole(k: Kit, finish: string, a: Point, b: Point, radius: number, colour: string, sides = 6) {
  const way = unit(sum(b, times(a, -1)))
  const side = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
  const top = cross(side, way)
  const out = (i: number): Point => { const t = i / sides * Math.PI * 2; return sum(times(side, Math.cos(t)), times(top, Math.sin(t))) }
  for (let i = 0; i < sides; i++) {
    const [p, q] = [out(i), out(i + 1)]
    const [r, s] = [times(p, radius), times(q, radius)]
    k.quad(finish, sum(a, r), sum(b, r), sum(b, s), sum(a, s), colour, undefined, [p, p, q, q])
    k.tri(finish, b, sum(b, s), sum(b, r), colour)
    k.tri(finish, a, sum(a, r), sum(a, s), colour)
  }
}

interface Slope {
  /** A point of its lower edge, the way along it from left to right as one looks at the roof, and the way up it. */
  foot: Point; along: Point; up: Point
  long: number
  /** From where to where it reaches along, at a share of the way up. */
  from(t: number): number
  to(t: number): number
}
/** Slates at the eaves are deep and wide, and at the ridge a third of that. */
const [DEEPEST, LEAST] = [0.44, 0.19]

/** A slope of limestone slates in courses that grow smaller towards the ridge. Each course lies on the one below; where there is room, each slate does. */
export function slates(k: Kit, random: Random, { foot, along, up, long, from, to }: Slope, colour: string) {
  const out = unit(cross(along, up))
  const at = (s: number, h: number, lift: number) => sum(foot, times(along, s), times(up, h), times(out, lift))
  let row = Math.floor(random() * 40)
  for (let h = -0.05; h < long - 0.02;) {
    const deep = Math.min(DEEPEST + (LEAST - DEEPEST) * Math.max(0, h) / long, long - h)
    const [t0, t1] = [Math.max(0, h / long), Math.min(1, (h + deep) / long)]
    const wide = 0.24 + deep * 0.42
    const [a0, b0, a1, b1] = [from(t0), to(t0), from(t1), to(t1)]
    row += 1
    const [lift, butt] = [0.05, 0.034]
    /** One slate, or a whole course of them. */
    const lay = (s0: number, s1: number, p0: number, p1: number, lower: number, lifted: number, tone: string) => {
      const n0 = s0 / wide + row * 0.5
      const n1 = s1 / wide + row * 0.5
      const [a, b] = [at(s0, h - lower, lifted), at(s1, h - lower, lifted)]
      k.quad('limeslate', a, b, at(p1, h + deep + 0.03, 0.012), at(p0, h + deep + 0.03, 0.012), tone, [[n0, row], [n1, row], [p1 / wide + row * 0.5, row + 1], [p0 / wide + row * 0.5, row + 1]])
      k.quad('limeslate', at(s0, h - lower, lifted - butt), at(s1, h - lower, lifted - butt), b, a, '#4c463a', [[n0, row], [n1, row], [n1, row], [n0, row]])
    }
    if (!k.fine) lay(a0, b0, a1, b1, 0, lift, colour)
    else {
      const first = Math.ceil(a0 / wide + row * 0.5)
      const cuts = [a0]
      for (let n = first; (n - row * 0.5) * wide < b0; n++) if ((n - row * 0.5) * wide > a0 + 0.02) cuts.push((n - row * 0.5) * wide)
      cuts.push(b0)
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [s0, s1] = [cuts[i], cuts[i + 1]]
        lay(s0, s1, i ? Math.max(a1, s0) : a1, i + 2 < cuts.length ? Math.min(b1, s1) : b1, random() * 0.035, lift + (random() - 0.4) * 0.016, shade(colour, 0.84 + random() * 0.3))
      }
    }
    h += deep
  }
}

/** A round thing turned about a spot, smooth all over, as the kit's own are not: a ball, a mushroom of stone. */
export function turned(k: Kit, finish: string, u: number, v: number, profile: readonly (readonly [radius: number, y: number])[], colour: string, sides = 12) {
  const at = (i: number, n: number): Point => { const a = n / sides * Math.PI * 2; return [u + Math.sin(a) * profile[i][0], profile[i][1], v + Math.cos(a) * profile[i][0]] }
  const way = (i: number, n: number): Point => {
    const [[r0, y0], [r1, y1]] = [profile[Math.max(0, i - 1)], profile[Math.min(profile.length - 1, i + 1)]]
    const a = n / sides * Math.PI * 2
    return unit([Math.sin(a) * (y1 - y0), r0 - r1, Math.cos(a) * (y1 - y0)])
  }
  for (let i = 0; i + 1 < profile.length; i++) for (let n = 0; n < sides; n++) {
    const metre = (a: number, b: number): [number, number] => [b / sides * 6.283 * 0.2 + u, profile[a][1]]
    const [a, b, c, d] = [at(i, n), at(i, n + 1), at(i + 1, n + 1), at(i + 1, n)]
    if (profile[i + 1][0] > 0.001) k.quad(finish, a, b, c, d, colour, [metre(i, n), metre(i, n + 1), metre(i + 1, n + 1), metre(i + 1, n)], [way(i, n), way(i, n + 1), way(i + 1, n + 1), way(i + 1, n)])
    else k.tri(finish, a, b, c, colour)
  }
}

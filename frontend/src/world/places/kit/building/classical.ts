import type { Shape } from '../shape'
import { type Point, type Raised, type Spot, Faces } from './Faces'
import type { Kit, Profile } from './Kit'
import { arc } from './Kit'
import type { Wall } from './Walls'

// What every classical front has, wherever it stands: columns, capitals, pediments, arches, steps, soffits and railings.

/** The underside of a flat outline: ceilings of porches, and the undersides of balconies. */
export function soffit(k: Faces, finish: string, outline: readonly Spot[], y: number, colour: string) {
  const middle: Spot = [outline.reduce((sum, [u]) => sum + u, 0) / outline.length, outline.reduce((sum, [, v]) => sum + v, 0) / outline.length]
  outline.forEach(([u, v], i) => {
    const [p, q] = outline[(i + 1) % outline.length]
    const turned = (u - middle[0]) * (q - middle[1]) - (v - middle[1]) * (p - middle[0]) > 0
    const [a, b]: [Point, Point] = turned ? [[u, y, v], [p, y, q]] : [[p, y, q], [u, y, v]]
    k.tri(finish, [middle[0], y, middle[1]], a, b, colour)
  })
}

/** A round column from its foot to the underside of its capital, a little narrower at its top, with a moulded base. */
export function column(k: Faces, finish: string, [u, v]: Spot, foot: number, top: number, radius: number, colour: string, sides = 16) {
  const r = radius
  k.lathe(finish, u, v, [[r * 1.42, foot], [r * 1.42, foot + r * 0.24], [r * 1.34, foot + r * 0.3], [r * 1.38, foot + r * 0.48], [r * 1.12, foot + r * 0.6], [r * 1.2, foot + r * 0.76], [r, foot + r * 0.9],
    [r * 0.995, foot + (top - foot) * 0.33], [r * 0.93, foot + (top - foot) * 0.7], [r * 0.845, top]], colour, sides)
  k.box(finish, [u - r * 1.45, foot - r * 0.02, v - r * 1.45], [u + r * 1.45, foot + r * 0.12, v + r * 1.45], colour)
}

/** An Ionic capital for a column a metre across, its volutes turned outwards at every corner. It stands on nought and is 0.72 high. With `sides` of 6 or fewer it is a plain one for small screens, with a fifth of the faces. `flat` is for a flat column: what would be within the wall is left out, and its front is where v grows. */
export function ionic(colour: string, sides = 10, flat = false): Shape {
  const k = new Faces(() => 0.5)
  const CREST = 0.72
  const plain = sides <= 6
  k.lathe('painted', 0, 0, plain ? [[0.43, 0], [0.56, 0.3], [0.5, 0.5]] : [[0.43, 0], [0.47, 0.06], [0.44, 0.12], [0.56, 0.3], [0.5, 0.42]], colour, plain ? sides : sides + 2)
  for (let corner = 0; corner < 4; corner++) {
    const a = Math.PI / 4 + corner * Math.PI / 2
    if (flat && Math.cos(a) < 0) continue
    const [out, side]: [Spot, Spot] = [[Math.sin(a), Math.cos(a)], [Math.cos(a), -Math.sin(a)]]
    // a scroll: a disc on edge, seen from either side, with its eye standing out
    const [R, T, reach, y] = [0.25, 0.1, 0.56, 0.3]
    const at = (t: number, r: number, s: number): Point => [out[0] * (reach + Math.cos(t) * r) + side[0] * s, y + Math.sin(t) * r, out[1] * (reach + Math.cos(t) * r) + side[1] * s]
    for (let i = 0; i < sides; i++) {
      const [t0, t1] = [i / sides * Math.PI * 2, (i + 1) / sides * Math.PI * 2]
      k.quad('painted', at(t0, R, T), at(t0, R, -T), at(t1, R, -T), at(t1, R, T), colour)
      for (const s of [-1, 1]) {
        const ring = (r0: number, r1: number, d0: number, d1: number, tone: string) => {
          const [p, q, m, n] = [at(t0, r0, s * d0), at(t1, r0, s * d0), at(t1, r1, s * d1), at(t0, r1, s * d1)]
          if (s > 0) k.quad('painted', n, m, q, p, tone)
          else k.quad('painted', p, q, m, n, tone)
        }
        if (plain) {
          ring(R, 0.02, T, T, colour)
          continue
        }
        ring(R, R * 0.72, T, T, colour)
        ring(R * 0.72, R * 0.5, T, T * 0.4, '#a8a196')
        ring(R * 0.5, 0.02, T * 1.1, T * 1.3, colour)
      }
    }
  }
  if (!plain) k.box('painted', [-0.55, 0.5, -0.55], [0.55, 0.58, 0.55], colour, '')
  k.box('painted', [-0.64, 0.58, -0.64], [0.64, CREST, 0.64], colour, '')
  return k.raise()[0].shape
}

/** What lies on columns: two bands, a plain frieze, small blocks and a cornice, from `y` up to `y + high`. The outside is on the left of the way its line runs. */
export function entablature(k: Kit, line: readonly Spot[], y: number, high: number, { colour = '#f1ede2', finish = 'painted', closed = false, blocks = 0.56 } = {}) {
  const h = (share: number) => y + high * share
  const profile: Profile = [[0, h(0)], [0, h(0.14)], [0.05, h(0.145)], [0.05, h(0.3)], [0.12, h(0.32)], [0.12, h(0.36)], [0.02, h(0.37)], [0.02, h(0.64)], [0.14, h(0.68)], [0.14, h(0.78)], [0.62, h(0.8)], [0.62, h(0.9)], [0.74, h(1)], [0, h(1.03)]]
  k.sweep(finish, line, profile, colour, closed)
  if (!k.fine || !blocks) return
  const n = line.length
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b] = [line[i], line[(i + 1) % n]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [p, q] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const count = Math.max(1, Math.round(long / blocks))
    for (let m = 0; m < count; m++) {
      const s = (m + 0.5) * long / count
      const at = (along: number, up: number, out: number): Point => [a[0] + p * (s + along) + q * out, up, a[1] + q * (s + along) - p * out]
      const w = blocks * 0.24
      k.quad(finish, at(w, h(0.7), 0.52), at(-w, h(0.7), 0.52), at(-w, h(0.79), 0.52), at(w, h(0.79), 0.52), colour)
      k.quad(finish, at(w, h(0.7), 0.13), at(-w, h(0.7), 0.13), at(-w, h(0.7), 0.52), at(w, h(0.7), 0.52), '#b9b1a4')
      k.quad(finish, at(-w, h(0.7), 0.52), at(-w, h(0.7), 0.13), at(-w, h(0.79), 0.13), at(-w, h(0.79), 0.52), colour)
      k.quad(finish, at(w, h(0.7), 0.13), at(w, h(0.7), 0.52), at(w, h(0.79), 0.52), at(w, h(0.79), 0.13), colour)
    }
  }
}

/** The frame round a window, and over it nothing, a straight hood, a gable, or a bow. */
export function surround(k: Kit, W: Wall, { s, w, y0, y1 }: { s: number; w: number; y0: number; y1: number }, head: 'plain' | 'hood' | 'gable' | 'bow', { colour = '#f4f1e8', finish = 'painted', out = 0 } = {}) {
  const e = w * 0.17
  const [a, b] = [s - w / 2, s + w / 2]
  const D = out + 0.09
  k.block(finish, W, a - e, a, y0, y1 + e, out - 0.02, D, colour, 'b')
  k.block(finish, W, b, b + e, y0, y1 + e, out - 0.02, D, colour, 'b')
  k.block(finish, W, a, b, y1, y1 + e, out - 0.02, D, colour)
  if (head === 'plain') return
  const [L, R, foot] = [a - e * 2.2, b + e * 2.2, y1 + e * 1.9]
  for (const at of [L + e * 0.1, R - e * 1.1]) k.block(finish, W, at, at + e, y1 - w * 0.22, foot, out, out + 0.24, colour)
  k.block(finish, W, L - 0.06, R + 0.06, foot, foot + e * 0.75, out, out + 0.34, colour)
  if (head === 'hood') return
  const [rise, base] = [(R - L) * (head === 'gable' ? 0.2 : 0.18), foot + e * 0.75]
  const steps = head === 'gable' ? 2 : 8
  const top = (i: number): [number, number] => {
    const t = i / steps
    return [L - 0.06 + (R - L + 0.12) * t, base + (head === 'gable' ? rise * (1 - Math.abs(t * 2 - 1)) : rise * (1 - (t * 2 - 1) ** 2))]
  }
  for (let i = 0; i < steps; i++) {
    const [[s0, h0], [s1, h1]] = [top(i), top(i + 1)]
    const T = e * 0.62
    k.quad(finish, W.at(s1, base, out + 0.1), W.at(s0, base, out + 0.1), W.at(s0, h0, out + 0.1), W.at(s1, h1, out + 0.1), '#dcd6c9')
    k.quad(finish, W.at(s1, h1, out + 0.34), W.at(s0, h0, out + 0.34), W.at(s0, h0 + T, out + 0.34), W.at(s1, h1 + T, out + 0.34), colour)
    k.quad(finish, W.at(s1, h1 + T, out + 0.34), W.at(s0, h0 + T, out + 0.34), W.at(s0, h0 + T, out), W.at(s1, h1 + T, out), colour)
    k.quad(finish, W.at(s1, h1, out + 0.1), W.at(s0, h0, out + 0.1), W.at(s0, h0, out + 0.34), W.at(s1, h1, out + 0.34), '#b9b1a4')
  }
}

/** A round-headed opening drawn on a wall: a dark hollow, its stones about it, and a lit or a dark room within. */
export function arch(k: Kit, W: Wall, { s, w, foot, spring, colour = '#efeadd', deep = '#241c18', finish = 'painted', out = 0 }: { s: number; w: number; foot: number; spring: number; colour?: string; deep?: string; finish?: string; out?: number }) {
  const [r, N] = [w / 2, 10]
  const at = (t: number, by: number, d: number): Point => W.at(s - Math.cos(t) * by, spring + Math.sin(t) * by, d)
  k.face('lead', W, s - r, s + r, foot, spring, out + 0.015, deep)
  for (let i = 0; i < N; i++) {
    const [t0, t1] = [i / N * Math.PI, (i + 1) / N * Math.PI]
    k.tri('lead', W.at(s, spring, out + 0.015), at(t0, r, out + 0.015), at(t1, r, out + 0.015), deep)
    k.quad(finish, at(t0, r, out + 0.07), at(t0, r + 0.32, out + 0.07), at(t1, r + 0.32, out + 0.07), at(t1, r, out + 0.07), colour)
    k.quad(finish, at(t0, r, out), at(t0, r, out + 0.07), at(t1, r, out + 0.07), at(t1, r, out), '#8f877b')
    k.quad(finish, at(t0, r + 0.32, out + 0.07), at(t0, r + 0.32, out), at(t1, r + 0.32, out), at(t1, r + 0.32, out + 0.07), colour)
  }
}

/** An iron railing a metre high along a line, or lower. It is seen through between its bars. */
export function rail(k: Kit, line: readonly Spot[], y: number | ((i: number) => number), high = 1, colour = '#17181a') {
  const up = typeof y === 'number' ? () => y : y
  let run = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    k.quad('railing', [b[0], up(i + 1), b[1]], [a[0], up(i), a[1]], [a[0], up(i) + high, a[1]], [b[0], up(i + 1) + high, b[1]], colour, [[run + long, 0], [run, 0], [run, 1], [run + long, 1]])
    run += long
  }
}

/** A flight of steps round a middle: from one angle, at its top, to another, at its foot. Radians as `arc` has them. */
export function winding(k: Kit, middle: Spot, inner: number, outer: number, from: number, to: number, top: number, foot: number, { steps = 22, finish = 'painted', colour = '#e4dfd3', below = foot - 0.5 } = {}) {
  const turn = Math.sign(to - from)
  for (let i = 0; i < steps; i++) {
    const [a, b] = [from + (to - from) * i / steps, from + (to - from) * (i + 1) / steps]
    const y = top - (top - foot) * (i + 1) / (steps + 1)
    const [ring0, ring1] = [arc(middle, inner, a, b, 1), arc(middle, outer, a, b, 1)]
    const up = ([u, v]: Spot, h: number): Point => [u, h, v]
    const face = (p: Spot, q: Spot, h0: number, h1: number, flip: boolean) => (flip ? k.quad(finish, up(q, h0), up(p, h0), up(p, h1), up(q, h1), colour) : k.quad(finish, up(p, h0), up(q, h0), up(q, h1), up(p, h1), colour))
    if (turn < 0) k.quad(finish, up(ring1[0], y), up(ring0[0], y), up(ring0[1], y), up(ring1[1], y), colour)
    else k.quad(finish, up(ring0[0], y), up(ring1[0], y), up(ring1[1], y), up(ring0[1], y), colour)
    face(ring1[0], ring1[1], below, y, turn < 0)
    face(ring0[0], ring0[1], below, y, turn > 0)
    face(ring0[1], ring1[1], y - (top - foot) / (steps + 1), y, turn > 0)
  }
}

/** A straight flight that comes down towards v, or away from it for a depth below nought. */
export function flight(k: Kit, finish: string, u0: number, u1: number, v: number, top: number, foot: number, { tread = 0.36, rise = 0.16, colour = '#e2ddd1', way = 1 } = {}) {
  const steps = Math.max(1, Math.round((top - foot) / rise))
  for (let i = 0; i < steps; i++) {
    const y = top - (top - foot) * (i + 1) / (steps + 1)
    const [a, b] = [v + way * i * tread, v + way * (i + 1) * tread]
    k.box(finish, [u0, foot - 0.5, Math.min(a, b)], [u1, y, Math.max(a, b)], colour)
  }
  return v + way * steps * tread
}

/** Gives back what some faces make, by finish, for shapes that are set down many times. */
export const shapeFrom = (draw: (k: Faces) => void): Raised[] => {
  const k = new Faces(() => 0.5)
  draw(k)
  return k.raise()
}

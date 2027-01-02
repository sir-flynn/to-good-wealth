import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import { DRESSED, SLATE, STONE } from './measures'

// What Scottish fronts of the last century but one are put together from: lights in a row between slim posts, gables with a stone edge, steep
// slates, and stacks with round hoods.

/** Several lights side by side in one frame of dressed stone. */
export interface Lights { s: number; y0: number; y1: number; widths: readonly number[]; post?: number; nx?: number; ny?: number; floor?: number; type?: number; /** A small gable over it. */ head?: 'gable' | 'hood'; colour?: string; sill?: boolean; recess?: number; dark?: boolean }

const wide = ({ widths, post = 0.2 }: Lights) => widths.reduce((sum, w) => sum + w, 0) + post * (widths.length - 1)

/** The holes it needs in its wall. */
export function holes(of: Lights): Opening[] {
  const { s, y0, y1, widths, post = 0.2, nx = 1, ny = 2, floor = 0, type = GLAZING.sashes, recess = 0.22, dark } = of
  let at = s - wide(of) / 2
  return widths.map((w) => {
    at += w + post
    return { s: at - post - w / 2, w, y0, y1, nx, ny, type, floor, recess, sill: false, dark }
  })
}

/** Its frame, sill and head, standing out from the wall. */
export function frame(k: Kit, W: Wall, of: Lights, out = 0) {
  const { s, y0, y1, head, colour = DRESSED, sill = true } = of
  const [a, b] = [s - wide(of) / 2, s + wide(of) / 2]
  const [e, D] = [0.24, out + 0.07]
  k.block('ashlar', W, a - e, a, y0, y1, out - 0.02, D, colour, 'tb')
  k.block('ashlar', W, b, b + e, y0, y1, out - 0.02, D, colour, 'tb')
  k.block('ashlar', W, a - e, b + e, y1, y1 + 0.3, out - 0.02, D, colour)
  if (sill) k.block('ashlar', W, a - e - 0.06, b + e + 0.06, y0 - 0.2, y0, out - 0.02, out + 0.15, colour)
  if (!head) return
  const foot = y1 + 0.3
  k.block('ashlar', W, a - e - 0.14, b + e + 0.14, foot, foot + 0.15, out - 0.02, out + 0.27, colour)
  if (head === 'gable') gable(k, W, s - 1.05, s + 1.05, foot + 0.15, foot + 0.85, { out: out + 0.02, thick: 0.15, deep: 0.16, back: 0 })
}

/** A strip of stone that climbs along a wall from one spot to another, the first of them on the left as one looks at it. */
function climb(k: Kit, finish: string, W: Wall, [sa, ya]: Spot, [sb, yb]: Spot, thick: number, inner: number, outer: number, colour: string) {
  const at = (s: number, y: number, out: number) => W.at(s, y, out)
  k.quad(finish, at(sa, ya, outer), at(sb, yb, outer), at(sb, yb + thick, outer), at(sa, ya + thick, outer), colour)
  k.quad(finish, at(sb, yb, inner), at(sa, ya, inner), at(sa, ya + thick, inner), at(sb, yb + thick, inner), colour)
  k.quad(finish, at(sa, ya + thick, outer), at(sb, yb + thick, outer), at(sb, yb + thick, inner), at(sa, ya + thick, inner), colour)
  k.quad(finish, at(sa, ya, inner), at(sb, yb, inner), at(sb, yb, outer), at(sa, ya, outer), '#8b7d68')
}

/** A gable on a wall: its face, and a moulded edge that stands out before it and over the slates behind. */
export function gable(k: Kit, W: Wall, s0: number, s1: number, y: number, peak: number, { out = 0, thick = 0.26, deep = 0.2, back = 0.4, face = 'ashlar', colour = DRESSED, edge = DRESSED } = {}) {
  const m = (s0 + s1) / 2
  k.tri(face, W.at(s1, y, out), W.at(s0, y, out), W.at(m, peak, out), colour)
  climb(k, 'ashlar', W, [s1 + 0.12, y], [m, peak], thick, out - back, out + deep, edge)
  climb(k, 'ashlar', W, [m, peak], [s0 - 0.12, y], thick, out - back, out + deep, edge)
  if (deep < 0.18) return
  climb(k, 'ashlar', W, [s1, y - 0.06], [m, peak - 0.14], 0.16, out - 0.02, out + deep * 0.5, edge) // a second, smaller moulding below it
  climb(k, 'ashlar', W, [m, peak - 0.14], [s0, y - 0.06], 0.16, out - 0.02, out + deep * 0.5, edge)
}

/** A roof with its ridge along u or v. `hips` says how far in from either end the ridge begins. */
export function pitched(k: Kit, along: 'u' | 'v', [u0, v0, u1, v1]: readonly [number, number, number, number], eaves: number, ridge: number, [h0, h1]: Spot = [0, 0], { colour = SLATE, finish = 'slate' } = {}) {
  const q = (...[a, b, c, d]: Point[]) => k.quad(finish, a, b, c, d, colour)
  if (along === 'u') {
    const m = (v0 + v1) / 2
    const [A, B]: Point[] = [[u0 + h0, ridge, m], [u1 - h1, ridge, m]]
    q([u0, eaves, v1], [u1, eaves, v1], B, A)
    q([u1, eaves, v0], [u0, eaves, v0], A, B)
    if (h1) k.tri(finish, [u1, eaves, v1], [u1, eaves, v0], B, colour)
    if (h0) k.tri(finish, [u0, eaves, v0], [u0, eaves, v1], A, colour)
  } else {
    const m = (u0 + u1) / 2
    const [A, B]: Point[] = [[m, ridge, v0 + h0], [m, ridge, v1 - h1]]
    q([u0, eaves, v0], [u0, eaves, v1], B, A)
    q([u1, eaves, v1], [u1, eaves, v0], A, B)
    if (h1) k.tri(finish, [u0, eaves, v1], [u1, eaves, v1], B, colour)
    if (h0) k.tri(finish, [u1, eaves, v0], [u0, eaves, v0], A, colour)
  }
}

/** Two roofs of one height that cross over a square, so that every side may be a gable. */
export function crossed(k: Kit, [u0, v0, u1, v1]: readonly [number, number, number, number], eaves: number, ridge: number, colour = SLATE) {
  const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2]
  const top: Point = [mu, ridge, mv]
  const corners: Spot[] = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]
  corners.forEach(([u, v], i) => {
    const [p, q] = corners[(i + 1) % 4]
    const peak: Point = [(u + p) / 2, ridge, (v + q) / 2]
    k.tri('slate', [u, eaves, v], peak, top, colour)
    k.tri('slate', [p, eaves, q], top, peak, colour)
  })
}

/** A stack of stone with a ledge round its top and a round hood over its pots. */
export function stack(k: Kit, [u, v]: Spot, foot: number, top: number, { wide: w = 1, long = 2, colour = STONE, hood = true } = {}) {
  const [a, b] = [w / 2, long / 2]
  k.box('stone', [u - a, foot, v - b], [u + a, top, v + b], colour)
  k.box('ashlar', [u - a - 0.12, top - 0.5, v - b - 0.12], [u + a + 0.12, top - 0.26, v + b + 0.12], DRESSED, '')
  k.box('ashlar', [u - a - 0.06, top - 0.02, v - b - 0.06], [u + a + 0.06, top + 0.1, v + b + 0.06], DRESSED, '')
  if (!hood) return
  const N = k.fine ? 7 : 4
  const ring = (i: number, r: number): Spot => [-Math.cos(i / N * Math.PI) * r * (a + 0.02), Math.sin(i / N * Math.PI) * r * 0.55]
  for (let i = 0; i < N; i++) {
    const [[x0, y0], [x1, y1]] = [ring(i, 1), ring(i + 1, 1)]
    const at = (x: number, y: number, z: number): Point => [u + x, top + 0.1 + y, v + z]
    k.quad('ashlar', at(x0, y0, -b), at(x0, y0, b), at(x1, y1, b), at(x1, y1, -b), DRESSED)
    k.tri('ashlar', at(0, 0, b), at(x1, y1, b), at(x0, y0, b), '#8f8068')
    k.tri('ashlar', at(0, 0, -b), at(x0, y0, -b), at(x1, y1, -b), '#8f8068')
  }
}

/** A row of stacks' pots, for plainer houses. */
export function pots(k: Kit, [u, v]: Spot, top: number, n: number, apart: number, colour = '#b08a66') {
  for (let i = 0; i < n; i++) k.lathe('stucco', u, v + (i - (n - 1) / 2) * apart, [[0.15, top], [0.12, top + 0.55], [0.16, top + 0.6], [0.02, top + 0.6]], colour, k.fine ? 7 : 4)
}

/** Something solid within a house, never seen: glass throws no shade, and a low sun would shine in at one side and out at the other. */
export const core = (k: Kit, from: Point, to: Point) => k.box('lead', from, to, '#2b2b2b')

/** Walls round an outline, each from one corner to the next. */
export const sides = (outline: readonly Spot[]) => outline.map((a, i) => wall(a, outline[(i + 1) % outline.length]))

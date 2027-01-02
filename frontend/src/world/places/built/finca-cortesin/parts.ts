import type { Point, Spot } from '../../kit/building/Faces'
import { rail, soffit } from '../../kit/building/classical'
import { type Kit, offset } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import { BLACK, FRAMES, PITCH, SHADE, STRAW, WHITE } from './measures'

// What every house here is made of: limewashed walls, hipped roofs of pale clay, round arches, balconies, awnings and small white chimneys.

export const LIME = 'limewash'
export type Plot = readonly [u0: number, v0: number, u1: number, v1: number]
const HANG = 0.5
const UNDER = '#a39a8c'

/** A rounded row of tiles over a ridge or a hip. */
function capping(k: Kit, a: Point, b: Point) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2])
  const [p, q] = [(b[0] - a[0]) / long * 0.25, (b[2] - a[2]) / long * 0.25]
  const at = ([u, y, v]: Point, side: number, up: number): Point => [u - q * side, y + up, v + p * side]
  k.quad('caballete', at(a, 1, -0.03), at(b, 1, -0.03), at(b, 0, 0.15), at(a, 0, 0.15), STRAW, [[0, 1], [long, 1], [long, 0], [0, 0]])
  k.quad('caballete', at(b, -1, -0.03), at(a, -1, -0.03), at(a, 0, 0.15), at(b, 0, 0.15), STRAW, [[long, -1], [0, -1], [0, 0], [long, 0]])
}

/** The white moulding under the tiles, all round an outline, and the underside of the eaves. */
export function eaves(k: Kit, outline: readonly Spot[], y: number, closed = true) {
  k.sweep(LIME, outline, k.fine ? [[0, y - 0.46], [0.09, y - 0.42], [0.09, y - 0.3], [0.2, y - 0.22], [0.3, y - 0.08], [0.3, y - 0.03]] : [[0, y - 0.4], [0.3, y - 0.08]], WHITE, closed)
  k.sweep(LIME, outline, [[0.3, y - 0.05], [HANG, y - 0.05]], UNDER, closed)
}

/** A roof that slopes in from all four sides, or ends upright where `gables` names them: w, e, n or s. Roofs that run into one another make their own valleys. */
export function hipped(k: Kit, [u0, v0, u1, v1]: Plot, y: number, { hang = HANG, pitch = PITCH, colour = STRAW, gables = '' } = {}) {
  const [a, b, c, d] = [u0 - hang, v0 - hang, u1 + hang, v1 + hang]
  const along = c - a >= d - b
  const half = (along ? d - b : c - a) / 2
  const [foot, top] = [y - 0.02, y - 0.02 + half * pitch]
  const inset = (side: string) => (gables.includes(side) ? 0 : half)
  const ridge: [Point, Point] = along ? [[a + inset('w'), top, (b + d) / 2], [c - inset('e'), top, (b + d) / 2]] : [[(a + c) / 2, top, b + inset('n')], [(a + c) / 2, top, d - inset('s')]]
  const [nw, ne, se, sw]: Point[] = [[a, foot, b], [c, foot, b], [c, foot, d], [a, foot, d]]
  const slope = Math.hypot(half, top - foot)
  /** From the left end of its eaves to the right, as one looks at it. */
  const side = (left: Point, right: Point, over: Point, before: Point) => {
    const way = (p: Point) => Math.abs(p[0] - left[0]) * (left[2] === right[2] ? 1 : 0) + Math.abs(p[2] - left[2]) * (left[2] === right[2] ? 0 : 1)
    const from = left[0] + left[2]
    k.quad('tejas', left, right, over, before, colour, [[from, 0], [from + way(right), 0], [from + way(over), slope], [from + way(before), slope]])
    const low = (p: Point, by: number): Point => [p[0], p[1] - by, p[2]]
    k.quad('tejas', low(left, 0.17), low(right, 0.17), right, left, colour, [[from, -0.17], [from + way(right), -0.17], [from + way(right), -0.001], [from, -0.001]])
  }
  if (along) {
    side(sw, se, ridge[1], ridge[0])
    side(ne, nw, ridge[0], ridge[1])
    if (inset('e')) side(se, ne, ridge[1], ridge[1])
    if (inset('w')) side(nw, sw, ridge[0], ridge[0])
  } else {
    side(se, ne, ridge[0], ridge[1])
    side(nw, sw, ridge[1], ridge[0])
    if (inset('s')) side(sw, se, ridge[1], ridge[1])
    if (inset('n')) side(ne, nw, ridge[0], ridge[0])
  }
  if (k.fine) {
    if (Math.hypot(ridge[1][0] - ridge[0][0], ridge[1][2] - ridge[0][2]) > 0.3) capping(k, ridge[0], ridge[1])
    for (const [corner, end, on] of (along ? [[nw, 0, 'w'], [sw, 0, 'w'], [ne, 1, 'e'], [se, 1, 'e']] : [[nw, 0, 'n'], [ne, 0, 'n'], [sw, 1, 's'], [se, 1, 's']]) as [Point, 0 | 1, string][]) if (inset(on)) capping(k, corner, ridge[end])
  }
  return top
}

/** One slope against a wall, over a walk or a pergola: it falls the way `W` faces, from the wall's foot line out. */
export function leanTo(k: Kit, W: Wall, s0: number, s1: number, top: number, deep: number, { from = 0, colour = STRAW, pitch = PITCH, mitre = 0 } = {}) {
  const foot = top - deep * pitch
  const long = Math.hypot(deep, top - foot)
  k.quad('tejas', W.at(s1 - mitre, foot, from + deep), W.at(s0 + mitre, foot, from + deep), W.at(s0, top, from), W.at(s1, top, from), colour, [[-s1 + mitre, 0], [-s0 - mitre, 0], [-s0, long], [-s1, long]])
  k.quad('tejas', W.at(s1 - mitre, foot - 0.16, from + deep), W.at(s0 + mitre, foot - 0.16, from + deep), W.at(s0 + mitre, foot, from + deep), W.at(s1 - mitre, foot, from + deep), colour, [[-s1, -0.17], [-s0, -0.17], [-s0, -0.001], [-s1, -0.001]])
  k.quad('boards', W.at(s1, top - 0.2, from), W.at(s0, top - 0.2, from), W.at(s0 + mitre, foot - 0.14, from + deep), W.at(s1 - mitre, foot - 0.14, from + deep), '#9a7f5c')
}

export interface Arches { at: readonly number[]; wide: number; foot: number; spring: number; y0?: number; y1: number; s0?: number; s1?: number; out?: number; deep?: number; colour?: string; inner?: string; /** Nothing below the springing but what somebody else builds: columns. */ open?: boolean; finish?: string; /** How far its edges are rounded off, as plaster is. */ soft?: number }

/** A wall pierced by round arches, with its back, and the thickness of the wall within each. */
export function arches(k: Kit, W: Wall, { at, wide, foot, spring, y0 = foot, y1, s0 = 0, s1 = W.length, out = 0, deep = 0.45, colour = WHITE, inner = SHADE, open = false, finish = LIME, soft = 0 }: Arches) {
  const r = wide / 2
  const N = k.fine ? 14 : 9
  /** A face of the wall, or of its back. */
  const face = (a: number, b: number, ya: number, yb: number, yc = yb, yd = ya) => { // left and right as one stands before it: from b to a
    k.quad(finish, W.at(b, yd, out), W.at(a, ya, out), W.at(a, yb, out), W.at(b, yc, out), colour, [[-b, yd], [-a, ya], [-a, yb], [-b, yc]])
    k.quad(finish, W.at(a, ya, out - deep), W.at(b, yd, out - deep), W.at(b, yc, out - deep), W.at(a, yb, out - deep), inner, [[a, ya], [b, yd], [b, yc], [a, yb]])
  }
  let s = s0
  for (const middle of at) {
    const [a, b] = [middle - r - soft, middle + r + soft]
    if (a > s + 0.001) {
      face(s, a, open ? spring : y0, y1)
      if (open) k.quad(finish, W.at(a, spring, out - deep), W.at(s, spring, out - deep), W.at(s, spring, out), W.at(a, spring, out), inner)
    }
    if (!open) {
      const [p, q, lip] = [a + soft, b - soft, out - soft]
      k.quad(finish, W.at(p, foot, out - deep), W.at(p, foot, lip), W.at(p, spring, lip), W.at(p, spring, out - deep), inner)
      k.quad(finish, W.at(q, foot, lip), W.at(q, foot, out - deep), W.at(q, spring, out - deep), W.at(q, spring, lip), inner)
      if (soft) {
        const [front, into]: Point[] = [[W.facing[0], 0, W.facing[1]], [W.way[0], 0, W.way[1]]]
        const back: Point = [-into[0], 0, -into[2]]
        k.quad(finish, W.at(p, foot, lip), W.at(a, foot, out), W.at(a, spring, out), W.at(p, spring, lip), colour, undefined, [into, front, front, into])
        k.quad(finish, W.at(b, foot, out), W.at(q, foot, lip), W.at(q, spring, lip), W.at(b, spring, out), colour, undefined, [front, back, back, front])
      }
    }
    for (let i = 0; i < N; i++) {
      const [t0, t1] = [i / N * Math.PI, (i + 1) / N * Math.PI]
      const ring = (t: number, far: number) => [middle - Math.cos(t) * far, spring + Math.sin(t) * far]
      const [[x0, h0], [x1, h1], [X0, H0], [X1, H1]] = [ring(t0, r), ring(t1, r), ring(t0, r + soft), ring(t1, r + soft)]
      face(X0, X1, H0, y1, y1, H1)
      const towardsMiddle = (t: number): Point => [W.way[0] * Math.cos(t), -Math.sin(t), W.way[1] * Math.cos(t)]
      const [n0, n1] = [towardsMiddle(t0), towardsMiddle(t1)]
      k.quad(finish, W.at(x1, h1, out - deep), W.at(x0, h0, out - deep), W.at(x0, h0, out - soft), W.at(x1, h1, out - soft), inner, undefined, [n1, n0, n0, n1])
      const ahead: Point = [W.facing[0], 0, W.facing[1]]
      if (soft) k.quad(finish, W.at(x1, h1, out - soft), W.at(x0, h0, out - soft), W.at(X0, H0, out), W.at(X1, H1, out), colour, undefined, [n1, n0, ahead, ahead])
    }
    s = b
  }
  if (s < s1 - 0.001) {
    face(s, s1, open ? spring : y0, y1)
    if (open) k.quad(finish, W.at(s1, spring, out - deep), W.at(s, spring, out - deep), W.at(s, spring, out), W.at(s1, spring, out), inner)
  }
}

/** A black railing round three sides of a slab: a balcony before a tall window. */
export function balcony(k: Kit, W: Wall, s: number, half: number, floor: number, deep = 0.9) {
  k.block(LIME, W, s - half, s + half, floor - 0.16, floor, 0, deep, WHITE, 'b')
  soffitOf(k, W, s - half, s + half, floor - 0.16, deep)
  if (k.fine) for (const at of [s - half + 0.3, s + half - 0.3]) k.block(LIME, W, at - 0.09, at + 0.09, floor - 0.42, floor - 0.16, 0, deep * 0.62, SHADE)
  rail(k, [W.spot(s + half - 0.04, 0), W.spot(s + half - 0.04, deep - 0.05), W.spot(s - half + 0.04, deep - 0.05), W.spot(s - half + 0.04, 0)], floor, 1, BLACK)
}
const soffitOf = (k: Kit, W: Wall, s0: number, s1: number, y: number, deep: number) => soffit(k, LIME, [W.spot(s0, 0), W.spot(s1, 0), W.spot(s1, deep), W.spot(s0, deep)], y, '#a9a7a8')

/** A slanting awning of black canvas over a window, with a straight hem. */
export function awning(k: Kit, W: Wall, s: number, wide: number, top: number) {
  const [a, b, drop, deep] = [s - wide / 2, s + wide / 2, 0.85, 1.05]
  k.quad('canvas', W.at(b, top - drop, deep), W.at(a, top - drop, deep), W.at(a, top, 0.06), W.at(b, top, 0.06), BLACK)
  k.quad('canvas', W.at(b, top - drop - 0.22, deep), W.at(a, top - drop - 0.22, deep), W.at(a, top - drop, deep), W.at(b, top - drop, deep), BLACK)
  for (const at of [a, b]) k.tri('canvas', W.at(at, top, 0.06), W.at(at, top - drop, 0.06), W.at(at, top - drop, deep), BLACK)
}

/** A limewashed wall with its openings, and the floor of each: with reveals as deep as these one would look down between the pane and the wall. */
export function pierced(k: Kit, W: Wall, y0: number, y1: number, openings: readonly Opening[], colour: string, out = 0, s0 = 0, s1 = W.length) {
  k.front(LIME, W, y0, y1, openings, colour, out, s0, s1)
  for (const { s, w, y0: low, recess = 0.17 } of openings) k.quad(LIME, W.at(s + w / 2, low, out), W.at(s - w / 2, low, out), W.at(s - w / 2, low, out - recess), W.at(s + w / 2, low, out - recess), SHADE)
}

/** One leaf of a shutter, hung at `s` and as wide as `wide` says: to the right for more than nought, to the left for less. It stands `open` degrees off the wall. */
function leaf(k: Kit, W: Wall, s: number, wide: number, y0: number, y1: number, open: number) {
  const THICK = 0.045
  const [side, c, d] = [Math.sign(wide), Math.cos(open * Math.PI / 180), Math.sin(open * Math.PI / 180)]
  const long = Math.abs(wide)
  const at = (t: number, y: number, out: number): Point => W.at(s + side * (c * t - d * out), y, 0.05 + d * t + c * out)
  const face = (out: number, front: boolean) => {
    const [l, r] = (side > 0) === front ? [long, 0] : [0, long]
    k.quad('louvres', at(l, y0, out), at(r, y0, out), at(r, y1, out), at(l, y1, out), FRAMES, [[l, y0], [r, y0], [r, y1], [l, y1]])
  }
  face(THICK, true)
  face(0, false)
  const edge: Point[] = [at(long, y0, 0), at(long, y0, THICK), at(long, y1, THICK), at(long, y1, 0)]
  k.quad('louvres', ...(side > 0 ? edge : [edge[1], edge[0], edge[3], edge[2]]) as [Point, Point, Point, Point], FRAMES, [[-1, 0], [-1, 0], [-1, 1], [-1, 1]])
  const top: Point[] = [at(0, y1, THICK), at(long, y1, THICK), at(long, y1, 0), at(0, y1, 0)]
  k.quad('louvres', ...(side < 0 ? top : top.reverse()) as [Point, Point, Point, Point], FRAMES, [[-1, 0], [-1, 0], [-1, 1], [-1, 1]])
}

/** A pair of shutters of thin slats, as whoever slept there left them: folded back, half open, or one of each. */
export function shutters(k: Kit, W: Wall, { s, w, y0, y1 }: Pick<Opening, 's' | 'w' | 'y0' | 'y1'>, open: readonly [number, number] = [4, 4]) {
  const wide = w / 2 - 0.02
  leaf(k, W, s - w / 2, -wide, y0 + 0.02, y1 - 0.02, open[0])
  leaf(k, W, s + w / 2, wide, y0 + 0.02, y1 - 0.02, open[1])
}

/** What the rain leaves on the wall below a sill or a balcony. */
export function stain(k: Kit, W: Wall, s: number, half: number, y: number, long: number, out = 0.006) {
  if (k.fine) k.quad('streak', W.at(s + half, y - long, out), W.at(s - half, y - long, out), W.at(s - half, y, out), W.at(s + half, y, out), '#ffffff', [[-1, 1], [1, 1], [1, 0], [-1, 0]])
}

/** A grille of black iron over a window on the ground floor, standing out from the wall. */
export function grille(k: Kit, W: Wall, { s, w, y0, y1 }: Pick<Opening, 's' | 'w' | 'y0' | 'y1'>) {
  const [a, b] = [s - w / 2 - 0.08, s + w / 2 + 0.08]
  rail(k, [W.spot(b, 0), W.spot(b, 0.2), W.spot(a, 0.2), W.spot(a, 0)], y0 - 0.1, y1 - y0 + 0.2, BLACK)
}

/** A tall pair of glazed doors. */
export const french = (s: number, floor: number, more: Partial<Opening> = {}): Opening => ({ s, w: 1.3, y0: floor + 0.02, y1: floor + 2.5, nx: 2, ny: 4, type: GLAZING.greenFrame, recess: 0.36, sill: false, floor: 1, ...more })
/** A window of a bedroom. */
export const small = (s: number, sill: number, more: Partial<Opening> = {}): Opening => ({ s, w: 1.1, y0: sill, y1: sill + 1.6, nx: 2, ny: 3, type: GLAZING.door, recess: 0.34, floor: 2, ...more })

/** A small white chimney under a little roof of its own, on four posts. */
export function chimney(k: Kit, [u, v]: Spot, foot: number, top: number, turned = false) {
  const [a, b] = turned ? [0.45, 0.35] : [0.35, 0.45]
  k.box(LIME, [u - a, foot, v - b], [u + a, top, v + b], WHITE, 'b')
  k.box(LIME, [u - a - 0.08, top - 0.14, v - b - 0.08], [u + a + 0.08, top, v + b + 0.08], WHITE, '')
  if (k.fine) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(LIME, [u + x * (a - 0.06) - 0.06, top, v + z * (b - 0.06) - 0.06], [u + x * (a - 0.06) + 0.06, top + 0.3, v + z * (b - 0.06) + 0.06], WHITE)
  k.box('canvas', [u - a + 0.1, top, v - b + 0.1], [u + a - 0.1, top + 0.3, v + b - 0.1], '#3c3936', 't')
  const ring = offset(rect(u - a, v - b, u + a, v + b), 0.12)
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 4]
    k.tri('canvas', [q[0], top + 0.3, q[1]], [p[0], top + 0.3, p[1]], [u, top + 0.62, v], STRAW)
  })
}

/** A wall that holds earth back, of rough yellow stone under a white coping. The outside is on the left of the way it runs. */
export function retaining(k: Kit, line: readonly Spot[], foot: number, top: number, stone: string) {
  for (let i = 0; i + 1 < line.length; i++) {
    const W = wall(line[i], line[i + 1])
    k.face('rubble', W, 0, W.length, foot, top, 0, stone)
    k.block(LIME, W, -0.12, W.length + 0.12, top, top + 0.16, -0.4, 0.07, WHITE)
  }
}

/** Square white posts along a line with a black railing between them. */
export function posted(k: Kit, line: readonly Spot[], y: number, { every = 4, high = 1, wide = 0.34 } = {}) {
  for (let i = 0; i + 1 < line.length; i++) {
    const W = wall(line[i], line[i + 1])
    const n = Math.max(1, Math.round(W.length / every))
    const [half, step] = [wide / 2, W.length / n]
    for (let j = i ? 1 : 0; j <= n; j++) {
      const [u, v] = W.spot(j * step)
      k.box(LIME, [u - half, y, v - half], [u + half, y + high + 0.08, v + half], WHITE)
      k.box(LIME, [u - half - 0.05, y + high + 0.08, v - half - 0.05], [u + half + 0.05, y + high + 0.16, v + half + 0.05], WHITE, '')
    }
    for (let j = 0; j < n; j++) rail(k, [W.spot(j * step + half), W.spot((j + 1) * step - half)], y, high, BLACK)
  }
}

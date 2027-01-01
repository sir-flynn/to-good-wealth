import type { Point, Spot } from '../../kit/building/Faces'
import { type Kit, offset, type Profile } from '../../kit/building/Kit'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import { ball, facing, outOf } from './draw'
import { BACK, BAYS, BRICK, CORNICE, FRIEZE, FRONT, HALF, LEAD, LOWER, MIDDLE, PAINT, PARAPET, PILLARS, PLINTH, PORCH, RUBBED, STONE, UNDER, UPPER, WING } from './measures'

const ARCH = '#bd7a56'
/** A brighter red for the pillars, one hardly brighter than the wall for the bands at the corners, and the joints between those. */
const [BAND, QUOIN, JOINT] = ['#a95f44', '#9f5841', '#8a4837']

/** A sash window, lit or dark. The glass of this house is a finish of its own, which burns in every window that is not dark. */
export const sash = (s: number, w: number, y0: number, high: number, lit: boolean, more: Partial<Opening> = {}): Opening => ({ s, w, y0, y1: y0 + high, nx: 3, ny: 6, recess: 0.14, dark: !lit, ...more })

/** The flat arch of rubbed bricks over a window, its tall white keystone, and the stone sill. */
export function dress(k: Kit, W: Wall, { s, w, y0, y1 }: Opening, { arch = true, out = 0 } = {}) {
  const [half, high] = [w / 2, 0.42]
  const at = (d: number, y: number): Point => W.at(s + d, y, out + 0.012)
  k.block('ashlar', W, s - half - 0.11, s + half + 0.11, y0 - 0.15, y0, out - 0.05, out + 0.1, STONE)
  if (!arch) return
  facing(k, 'bricks', [at(-half - 0.02, y1), at(half + 0.02, y1), at(half + 0.2, y1 + high), at(-half - 0.2, y1 + high)], ARCH, outOf(W))
  const key = (d: number, y: number, by: number): Point => W.at(s + d, y, out + by)
  const [foot, top] = [y1 - 0.05, y1 + 0.64]
  facing(k, 'ashlar', [key(-0.12, foot, 0.09), key(0.12, foot, 0.09), key(0.2, top, 0.09), key(-0.2, top, 0.09)], STONE, outOf(W))
  for (const side of [-1, 1]) facing(k, 'ashlar', [key(side * 0.12, foot, 0.09), key(side * 0.2, top, 0.09), key(side * 0.2, top, 0), key(side * 0.12, foot, 0)], UNDER, [W.way[0] * side, 0, W.way[1] * side])
  facing(k, 'ashlar', [key(-0.2, top, 0.09), key(0.2, top, 0.09), key(0.2, top, 0), key(-0.2, top, 0)], STONE, [0, 1, 0])
  facing(k, 'ashlar', [key(-0.12, foot, 0.09), key(0.12, foot, 0.09), key(0.12, foot, 0), key(-0.12, foot, 0)], UNDER, [0, -1, 0])
}

/** Brick laid in bands about the corner of a wing, all but flush with its walls. `du` and `dv` are the ways from the corner into the house. */
function bands(k: Kit, [u, v]: Spot, du: number, dv: number, top: number, wide = 0.98) {
  const [pitch, high, out] = [0.73, 0.66, 0.018]
  const n = Math.floor((top - PLINTH) / pitch)
  const [u0, u1, v0, v1] = [u - du * out, u + du * wide, v - dv * out, v + dv * wide]
  /** Both outer faces of a band, set back by so much, and the thin ends where it meets the wall, which see no light. */
  const round = (low: number, high_: number, back: number, colour: string) => {
    const [a, b, c, d] = [u0 + du * back, u1 - du * back, v0 + dv * back, v1 - dv * back]
    facing(k, 'bricks', [[a, low, c], [b, low, c], [b, high_, c], [a, high_, c]], colour, [0, 0, -dv], [[a, low], [b, low], [b, high_], [a, high_]])
    facing(k, 'bricks', [[a, low, c], [a, low, d], [a, high_, d], [a, high_, c]], colour, [-du, 0, 0], [[c, low], [d, low], [d, high_], [c, high_]])
    facing(k, 'bricks', [[b, low, c], [b, low, v], [b, high_, v], [b, high_, c]], JOINT, [du, 0, 0])
    facing(k, 'bricks', [[a, low, d], [u, low, d], [u, high_, d], [a, high_, d]], JOINT, [0, 0, dv])
  }
  for (let i = 0; i <= n; i++) {
    const y = PLINTH + i * pitch
    const head = Math.min(y + high, top)
    round(y, head, 0, QUOIN)
    for (const [h, way, colour] of [[head, 1, QUOIN], [y, -1, JOINT]] as const) { // what shows of its top and its underside
      facing(k, 'bricks', [[u0, h, v0], [u1, h, v0], [u1, h, v], [u0, h, v]], colour, [0, way, 0])
      facing(k, 'bricks', [[u0, h, v], [u, h, v], [u, h, v1], [u0, h, v1]], colour, [0, way, 0])
    }
    if (head < top) round(head, Math.min(y + pitch, top), 0.008, JOINT)
  }
}

/** A flat pillar of brick on a wall, with a stone foot and a stone cap, and the shade it throws on either side. */
export function pillar(k: Kit, W: Wall, s: number, top: number) {
  const [half, out] = [0.43, 0.24]
  k.block('bricks', W, s - half, s + half, 0.5, top - 0.3, -0.02, out, BAND, 'bt')
  k.block('ashlar', W, s - half - 0.12, s + half + 0.12, -0.3, 0.4, -0.02, out + 0.12, STONE)
  k.block('ashlar', W, s - half - 0.06, s + half + 0.06, 0.4, 0.5, -0.02, out + 0.06, STONE)
  k.block('ashlar', W, s - half - 0.05, s + half + 0.05, top - 0.3, top - 0.2, -0.02, out + 0.05, STONE)
  k.block('ashlar', W, s - half - 0.11, s + half + 0.11, top - 0.2, top, -0.02, out + 0.11, STONE)
  for (const side of [-1, 1]) k.face('bricks', W, s + side * (half + 0.07) - 0.07, s + side * (half + 0.07) + 0.07, 0.5, top - 0.3, 0.008, '#87463a')
}

/** The stone cornice, with a row of square teeth under its ledge. It stands out half a metre at its top. */
export function cornice(k: Kit, line: readonly Spot[], top: number, { closed = false, teeth = true } = {}) {
  const at = (y: number) => top - 0.6 + y
  k.sweep('ashlar', line, [[0, at(-0.06)], [0.07, at(-0.02)], [0.07, at(0.1)], [0.12, at(0.14)], [0.12, at(0.32)]], STONE, closed)
  k.sweep('ashlar', line, [[0.12, at(0.32)], [0.44, at(0.35)]], UNDER, closed)
  k.sweep('ashlar', line, [[0.44, at(0.35)], [0.44, at(0.46)], [0.5, at(0.49)], [0.55, at(0.6)], [0.52, at(0.62)], [-0.2, at(0.66)]], STONE, closed)
  if (!teeth || !k.fine) return
  const n = line.length
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const W = wall(line[i], line[(i + 1) % n])
    const count = Math.max(1, Math.round(W.length / 0.43))
    for (let m = 0; m < count; m++) {
      const s = (m + 0.5) * W.length / count
      k.block('ashlar', W, s - 0.09, s + 0.09, at(0.15), at(0.33), 0.11, 0.33, STONE, 't')
    }
  }
}

/** The brick parapet over the cornice, with its stone coping, seen from the roof as well. */
function parapet(k: Kit, line: readonly Spot[], foot: number, top: number) {
  const inner = offset(line, -0.1, false)
  const walls: Profile = [[0, foot], [0, top - 0.17]]
  k.sweep('bricks', inner, walls, BRICK, false)
  k.sweep('ashlar', inner, [[0, top - 0.17], [0.07, top - 0.17], [0.07, top - 0.02], [-0.16, top + 0.03], [-0.42, top - 0.02], [-0.42, top - 0.17], [-0.35, top - 0.17]], STONE, false)
  k.sweep('bricks', inner, [[-0.35, top - 0.17], [-0.35, foot]], BRICK, false)
  for (const [end, next] of [[0, 1], [line.length - 1, line.length - 2]]) { // its ends, where a gable or another wall meets it
    const [p, q] = [inner[end], inner[next]]
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    const [du, dv] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
    const side: Spot = end ? [-dv, du] : [dv, -du]
    const at = (out: number, y: number): Point => [p[0] + side[0] * out, y, p[1] + side[1] * out]
    facing(k, 'ashlar', [at(0.07, foot), at(-0.42, foot), at(-0.42, top), at(0.07, top)], STONE, [-du, 0, -dv])
  }
}

interface Gable { half: number; foot: number; top: number; /** How far its lead roof runs back. */ deep: number; eye: number; lit?: boolean }
/** A broad gable: brick within deep white mouldings that climb to its point, a round window held by four keystones, and a roof of lead behind. */
export function gable(k: Kit, W: Wall, middle: number, { half, foot, top, deep, eye, lit = true }: Gable) {
  const way = outOf(W)
  const [OVER, THICK] = [0.55, 0.46]
  const edge = half + OVER
  const rise = top - THICK - foot
  /** The line its mouldings climb, by how far from the middle. */
  const line = (d: number) => foot + rise * (1 - Math.abs(d) / edge)
  const P = (d: number, up: number, out: number): Point => W.at(middle + d, line(d) + up, out)
  k.tri('bricks', W.at(middle + edge, foot, 0), W.at(middle - edge, foot, 0), W.at(middle, foot + rise, 0), BRICK)
  for (const side of [-1, 1]) {
    const band = (y0: number, y1: number, out: number, colour: string, from = edge) => facing(k, 'ashlar', [P(side * from, y0, out), P(0, y0, out), P(0, y1, out), P(side * from, y1, out)], colour, way)
    const under = (out0: number, out1: number, y: number, colour: string) => facing(k, 'ashlar', [P(side * edge, y, out0), P(0, y, out0), P(0, y, out1), P(side * edge, y, out1)], colour, [0, -1, 0])
    band(-0.34, -0.1, 0.09, STONE)
    band(-0.12, 0.08, 0.13, STONE)
    under(0, 0.13, -0.34, UNDER)
    under(0.13, 0.5, 0.06, UNDER)
    band(0.06, 0.2, 0.5, STONE)
    band(0.2, THICK, 0.56, PAINT)
    under(0.5, 0.56, 0.2, UNDER)
    const eaves = side * (edge + 0.02)
    const roof = [P(eaves, THICK, 0.6), P(0, THICK, 0.6), P(0, THICK, -deep), P(eaves, THICK, -deep)] as const
    facing(k, 'canvas', [...roof], LEAD, [0, 1, 0])
    facing(k, 'ashlar', [P(eaves, THICK, 0.6), P(eaves, THICK, -deep), P(eaves, -0.02, -deep), P(eaves, -0.02, 0.5)], STONE, [W.way[0] * side, 0, W.way[1] * side])
    if (k.fine) { // square blocks under the mouldings, as under the cornice
      const count = Math.round(edge / 0.43)
      for (let i = 0; i < count - 1; i++) {
        const d = side * (i + 0.5) * edge / count
        const [a, b] = [d - 0.085, d + 0.085]
        facing(k, 'ashlar', [P(a, -0.1, 0.36), P(b, -0.1, 0.36), P(b, 0.07, 0.36), P(a, 0.07, 0.36)], STONE, way)
        facing(k, 'ashlar', [P(a, -0.1, 0.1), P(b, -0.1, 0.1), P(b, -0.1, 0.36), P(a, -0.1, 0.36)], UNDER, [0, -1, 0])
        for (const [e, s] of [[a, -1], [b, 1]]) facing(k, 'ashlar', [P(e, -0.1, 0.1), P(e, -0.1, 0.36), P(e, 0.07, 0.36), P(e, 0.07, 0.1)], STONE, [W.way[0] * s, 0, W.way[1] * s])
      }
    }
  }
  // the back of it, seen from the roof
  for (const side of [-1, 1]) facing(k, 'canvas', [W.at(middle, foot, -deep), W.at(middle + side * edge, foot, -deep), P(side * edge, THICK, -deep), P(0, THICK, -deep)], LEAD, [-way[0], 0, -way[2]])
  const y = foot + (top - foot) * 0.4
  const [r, sides] = [eye / 2, k.fine ? 28 : 14]
  k.pane(W, middle - r, middle + r, y - r, y + r, 0.02, { nx: 2, ny: 2, type: 1, dark: !lit })
  const ring = (i: number, by: number, out: number): Point => W.at(middle + Math.cos(i / sides * Math.PI * 2) * by, y + Math.sin(i / sides * Math.PI * 2) * by, out)
  for (let i = 0; i < sides; i++) {
    const a = (i + 0.5) / sides * Math.PI * 2
    const away: Point = [W.way[0] * Math.cos(a), Math.sin(a), W.way[1] * Math.cos(a)]
    const [inner, outer] = [r * 0.94, r * 1.44]
    facing(k, 'ashlar', [ring(i, inner, 0.11), ring(i + 1, inner, 0.11), ring(i + 1, outer, 0.11), ring(i, outer, 0.11)], PAINT, way)
    facing(k, 'ashlar', [ring(i, outer, 0), ring(i + 1, outer, 0), ring(i + 1, outer, 0.11), ring(i, outer, 0.11)], STONE, away)
    facing(k, 'ashlar', [ring(i, inner, 0), ring(i + 1, inner, 0), ring(i + 1, inner, 0.11), ring(i, inner, 0.11)], UNDER, [-away[0], -away[1], -away[2]])
  }
  for (const [c, d] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const key = (along: number, across: number): Point => W.at(middle + along * c - across * d, y + along * d + across * c, 0.15)
    facing(k, 'ashlar', [key(r * 1.05, -r * 0.24), key(r * 2.05, -r * 0.42), key(r * 2.05, r * 0.42), key(r * 1.05, r * 0.24)], STONE, way)
    for (const e of [-1, 1]) {
      const flat = (along: number, across: number, out: number): Point => W.at(middle + along * c - across * d, y + along * d + across * c, out)
      facing(k, 'ashlar', [flat(r * 1.05, e * r * 0.24, 0.15), flat(r * 2.05, e * r * 0.42, 0.15), flat(r * 2.05, e * r * 0.42, 0), flat(r * 1.05, e * r * 0.24, 0)], UNDER, [-e * d * W.way[0], e * c, -e * d * W.way[1]])
    }
  }
}

/** The front: the middle part with its pillars and frieze, and two bays on either side of it. */
function front(k: Kit) {
  for (const side of [1, -1]) {
    const W = side > 0 ? wall([HALF, FRONT], [MIDDLE.half, FRONT]) : wall([-MIDDLE.half, FRONT], [-HALF, FRONT])
    const at = (u: number) => W.along(side * u)
    const windows = BAYS.outer.flatMap((u, i) => [sash(at(u), 1.2, LOWER.foot, LOWER.high, side > 0 ? i === 0 : i === 1), sash(at(u), 1.2, UPPER.foot, UPPER.high, side > 0 && i === 1, { floor: 1 })])
    k.front('bricks', W, PLINTH, CORNICE - 0.5, windows, BRICK)
    for (const each of windows) dress(k, W, each)
    for (const u of BAYS.outer) { // a sunk panel under each upper window
      const s = at(u)
      k.face('bricks', W, s - 0.6, s + 0.6, 4.94, 5.42, 0.006, '#8c4735')
      k.face('bricks', W, s - 0.6, s + 0.6, 5.385, 5.42, 0.01, '#6e3528')
      k.face('bricks', W, s - 0.6, s + 0.6, 4.9, 4.94, 0.012, QUOIN)
    }
  }
  const W = wall([MIDDLE.half, MIDDLE.front], [-MIDDLE.half, MIDDLE.front])
  const at = (u: number) => MIDDLE.half - u
  const lower = [-1, 1].map((side) => sash(at(side * BAYS.middle), 1.03, LOWER.foot, LOWER.high, true))
  const upper = [-BAYS.middle, -BAYS.inner, BAYS.inner, BAYS.middle].map((u) => sash(at(u), Math.abs(u) > 2 ? 1.03 : 1.2, UPPER.foot, UPPER.underFrieze, true, { floor: 1 }))
  // the door is an opening of its own, so the wall is laid round it
  const [d0, d1] = [at(0.98), at(-0.98)]
  k.front('bricks', W, PLINTH, PORCH.head - 0.2, [lower[1]], BRICK, 0, 0, d0)
  k.front('bricks', W, PLINTH, PORCH.head - 0.2, [lower[0]], BRICK, 0, d1)
  k.front('bricks', W, PORCH.head - 0.2, FRIEZE, upper, BRICK)
  for (const each of lower) dress(k, W, each)
  for (const each of upper) dress(k, W, each, { arch: false })
  for (const u of PILLARS) for (const side of [-1, 1]) pillar(k, W, at(side * u), FRIEZE)
  for (const side of [-1, 1]) k.face('bricks', side > 0 ? wall([MIDDLE.half, FRONT], [MIDDLE.half, MIDDLE.front]) : wall([-MIDDLE.half, MIDDLE.front], [-MIDDLE.half, FRONT]), 0, 0.36, PLINTH, FRIEZE, 0, BRICK)
  const frieze: Spot[] = [[MIDDLE.half, FRONT], [MIDDLE.half, MIDDLE.front], [-MIDDLE.half, MIDDLE.front], [-MIDDLE.half, FRONT]]
  k.sweep('painted', frieze, [[0, FRIEZE], [0.27, FRIEZE], [0.27, FRIEZE + 0.24], [0.31, FRIEZE + 0.25], [0.31, FRIEZE + 0.34], [0.25, FRIEZE + 0.37], [0.25, CORNICE - 0.62], [0.06, CORNICE - 0.62]], PAINT, false)
}

/** One of the two wings, set back from the front, with a window on each floor of it and two on its side. */
function wing(k: Kit, side: 1 | -1) {
  const { out, front: v1, back: v0, cornice: top } = WING
  const corners: Spot[] = [[HALF, v0], [out, v0], [out, v1], [HALF, v1]]
  const line = side > 0 ? corners : corners.map(([u, v]): Spot => [-u, v]).reverse()
  line.slice(1).forEach((b, i) => {
    const W = wall(line[i], b)
    const bays = i === 1 ? [W.length / 2 - 1.44, W.length / 2 + 1.44] : [W.length / 2]
    const windows = bays.flatMap((s, n) => [sash(s, 1.05, LOWER.foot, LOWER.high, i === (side > 0 ? 0 : 2) || (i === 1 && n === 0)), sash(s, 1.05, UPPER.foot - 0.48, UPPER.high, i === 1 && n === 1, { floor: 1 })])
    k.front('bricks', W, PLINTH, top - 0.5, windows, BRICK)
    for (const each of windows) dress(k, W, each)
  })
  bands(k, [side * out, v1], -side, -1, top - 0.6, 0.62)
  bands(k, [side * out, v0], -side, 1, top - 0.6, 0.62)
  k.sweep('bricks', line, [[0.05, -1.2], [0.05, PLINTH - 0.03], [0, PLINTH]], RUBBED, false)
  cornice(k, line, top)
  parapet(k, line, top, WING.parapet)
  k.cap(k.fine ? 'seamed' : 'canvas', line, top + 0.12, LEAD)
  for (const v of [v0 + 0.3, v1 - 0.3]) ball(k, side * (out - 0.32), v, WING.parapet, 0.3, STONE, k.fine ? 12 : 8)
}

/** What nobody sees from the ground: the flat lead, two small chimneys, and the glass dome over the stairs. */
function roof(k: Kit) {
  const line: Spot[] = [[HALF, BACK], [HALF, FRONT], [-HALF, FRONT], [-HALF, BACK]]
  k.cap(k.fine ? 'seamed' : 'canvas', line, CORNICE + 0.12, LEAD)
  const edge = MIDDLE.half + 0.5
  const [EDGE, GARDEN] = [edge, 3.7]
  parapet(k, [[-EDGE, FRONT], [-HALF, FRONT], [-HALF, BACK], [-GARDEN, BACK]], CORNICE, PARAPET)
  parapet(k, [[GARDEN, BACK], [HALF, BACK], [HALF, FRONT], [EDGE, FRONT]], CORNICE, PARAPET)
  for (const side of [-1, 1]) {
    for (const [u, v] of [[12, FRONT - 0.34], [7.2, FRONT - 0.34], [12, BACK + 0.34], [5.04, BACK + 0.34]]) ball(k, side * u, v, PARAPET, 0.3, STONE, k.fine ? 12 : 8)
    const [u, v, top] = [side * 6, 0.2, 12.5]
    k.box('bricks', [u - 0.6, CORNICE, v - 0.43], [u + 0.6, top, v + 0.43], BRICK)
    k.box('ashlar', [u - 0.68, top - 0.5, v - 0.51], [u + 0.68, top - 0.4, v + 0.51], STONE, '')
    k.box('ashlar', [u - 0.74, top, v - 0.57], [u + 0.74, top + 0.2, v + 0.57], STONE, '')
    for (const d of [-0.28, 0.28]) k.lathe('canvas', u + d, v, [[0.18, top + 0.2], [0.14, top + 0.62], [0.18, top + 0.68], [0.12, top + 0.7], [0, top + 0.6]], RUBBED, k.fine ? 10 : 6)
  }
  const [foot, mv, a, b] = [CORNICE + 0.64, -1.4, 1.8, 1.15]
  k.box('ashlar', [-2.1, CORNICE, mv - 1.4], [2.1, foot, mv + 1.4], STONE)
  const [N, M] = [k.fine ? 20 : 12, 4]
  const at = (i: number, j: number, by = 1): Point => {
    const [t, h] = [i / N * Math.PI * 2, j / M * Math.PI / 2]
    return [Math.sin(t) * Math.cos(h) * a * by, foot + Math.sin(h) * 0.85 * by, mv + Math.cos(t) * Math.cos(h) * b * by]
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) k.quad('glow', at(i, j), at(i + 1, j), at(i + 1, Math.min(j + 1, M - 0.1)), at(i, Math.min(j + 1, M - 0.1)), '#8b8f8c')
    if (k.fine && i % 2 === 0) for (let j = 0; j < M; j++) { // its white ribs
      const [p, q] = [at(i, j, 1.02), at(i, j + 1, 1.02)]
      const [du, dv] = [Math.cos(i / N * Math.PI * 2) * 0.035, -Math.sin(i / N * Math.PI * 2) * 0.035]
      facing(k, 'white', [[p[0] - du, p[1], p[2] - dv], [p[0] + du, p[1], p[2] + dv], [q[0] + du, q[1], q[2] + dv], [q[0] - du, q[1], q[2] - dv]], PAINT, [p[0], p[1] - foot + 0.5, p[2] - mv])
    }
  }
}

/** The house without its porch and its garden side. */
export function house(k: Kit) {
  k.trim = { finish: 'painted', colour: PAINT, reveal: '#d8d3c7' }
  front(k)
  for (const side of [1, -1]) {
    const W = side > 0 ? wall([HALF, BACK], [HALF, FRONT]) : wall([-HALF, FRONT], [-HALF, BACK])
    k.face('bricks', W, 0, W.length, PLINTH, CORNICE - 0.5, 0, BRICK) // its ends, mostly behind the wings
  }
  const line: Spot[] = [[HALF, BACK], [HALF, FRONT], [MIDDLE.half, FRONT], [MIDDLE.half, MIDDLE.front], [-MIDDLE.half, MIDDLE.front], [-MIDDLE.half, FRONT], [-HALF, FRONT], [-HALF, BACK]]
  k.sweep('bricks', line, [[0.06, -1.2], [0.06, PLINTH - 0.04], [0, PLINTH]], RUBBED)
  // over the frieze it stands a little further out
  cornice(k, line.map(([u, v], i): Spot => (i === 3 || i === 4 ? [u + Math.sign(u) * 0.2, v + 0.2] : i === 2 || i === 5 ? [u + Math.sign(u) * 0.2, v] : [u, v])), CORNICE, { closed: true })
  const front_ = wall([MIDDLE.half, MIDDLE.front + 0.2], [-MIDDLE.half, MIDDLE.front + 0.2])
  gable(k, front_, MIDDLE.half, { half: MIDDLE.half + 0.14, foot: CORNICE, top: 13.2, deep: 5, eye: 1 })
  wing(k, 1)
  wing(k, -1)
  roof(k)
}


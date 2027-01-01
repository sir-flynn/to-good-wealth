import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit, Profile } from '../../kit/building/Kit'
import { offset } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { arched, band, block, ellipse, facing, plate, turned } from './draw'
import { BEAM, BOTTLE, CORNICE, EAVES, FLOOR, HALF, HEADS, HONEY, IRON, lie, LONG, MOULD, OUT, PALE, PITCH, RIDGE, STAIN } from './measures'

const STONE = 'sandstone'
const SLATE = '#4b5057'
/** From the corner by the south round the front. */
const OUTLINE: readonly Spot[] = [[HALF, -LONG], [HALF, LONG], [-HALF, LONG], [-HALF, -LONG]]
const PIER = 1.3
const LEDGE = BEAM + 0.2
/** The three lights of the great window: its sill, the heads of the square ones, and where the round one begins. */
const [SILL, HEAD, SPRING] = [6.78, 8.68, 8.82]

/** The floor of the market, its plinth, and the steps to it from three sides. */
function floor(k: Kit) {
  for (let i = 0; i < 4; i++) {
    const W = wall(OUTLINE[i], OUTLINE[(i + 1) % 4])
    k.face(STONE, W, 0, W.length, -1.6, FLOOR - 0.16, 0.04, STAIN)
    k.block(STONE, W, -0.1, W.length + 0.1, FLOOR - 0.16, FLOOR, -0.3, 0.1, MOULD)
  }
  k.cap('paving', rect(-HALF, -LONG, HALF, LONG), FLOOR, '#a1917a')
  const foot = lie(0, LONG + 2)
  // four steps between the piers, and three broad ones below them from one side to the other
  const rise = (FLOOR - foot) / 7
  const slab = (u: number, v0: number, v1: number, top: number, tone: string) => {
    k.box('paving', [-u, foot - 1, v0], [u, top, v1], tone)
    k.box(STONE, [-u - 0.03, top - 0.06, v0], [u + 0.03, top, v1 + 0.035], PALE, '')
  }
  for (let i = 0; i < 3; i++) slab(HALF - 0.9, LONG, LONG + 0.42 + i * 0.34, FLOOR - (i + 1) * rise, ['#ab9a80', '#a4937a', '#a99880'][i])
  for (let i = 0; i < 3; i++) slab(HALF + 0.2 + i * 0.34, LONG, LONG + 1.66 + i * 0.5, FLOOR - (i + 4) * rise, ['#a6957b', '#ac9b81', '#a3927a'][i])
  for (const side of [1, -1]) for (let i = 0; i < 4; i++) { // and a few at either side
    const top = FLOOR - (i + 1) * 0.19
    const [a, b] = [side * HALF, side * (HALF + 0.4 + i * 0.34)]
    k.box('paving', [Math.min(a, b), -1.4, -1.3], [Math.max(a, b), top, 1.3], '#a5947b')
  }
  for (const u of [-3.35, 3.35]) { // iron rails beside the steps
    const line: [number, number][] = [[LONG + 0.2, FLOOR], [LONG + 1.3, FLOOR - 3.6 * rise], [LONG + 2.5, FLOOR - 6.2 * rise]]
    line.forEach(([v, y], i) => {
      turned(k, 'iron', u, v, [[0.022, y - 0.3], [0.022, y + 0.92]], IRON, 5)
      const next = line[i + 1]
      if (next) for (const up of [0.5, 0.92]) for (const s of [-1, 1]) facing(k, 'iron', [[u, y + up - 0.022, v], [u, next[1] + up - 0.022, next[0]], [u, next[1] + up + 0.022, next[0]], [u, y + up + 0.022, v]], IRON, [s, 0, 0])
    })
  }
}

/** A corner pier of deeply grooved blocks. */
function pier(k: Kit, u: number, v: number) {
  const h = PIER / 2
  const clockwise: Spot[] = [[u + h, v - h], [u + h, v + h], [u - h, v + h], [u - h, v - h]]
  const n = 9
  const each = (HEADS - FLOOR) / n
  for (let i = 0; i < n; i++) {
    const y = FLOOR + i * each
    const profile: Profile = k.fine ? [[-0.07, y], [0, y + 0.06], [0, y + each - 0.06], [-0.07, y + each]] : [[-0.06, y], [0, y + 0.07], [0, y + each]]
    k.sweep(STONE, clockwise, profile, [HONEY, MOULD, '#9f8360', '#ab9270'][(i * 7 + (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0)) % 4])
  }
}

/** A plain Tuscan column on its square block. */
function column(k: Kit, u: number, v: number, sides: number) {
  const green = '#8b8d70'
  k.box(STONE, [u - 0.37, FLOOR, v - 0.37], [u + 0.37, FLOOR + 0.2, v + 0.37], '#97906f')
  const [foot, top] = [FLOOR + 0.2, HEADS]
  turned(k, 'painted', u, v, [[0.36, foot], [0.37, foot + 0.05], [0.36, foot + 0.11], [0.33, foot + 0.13]], green, sides)
  turned(k, 'painted', u, v, [[0.31, foot + 0.13], [0.31, foot + 0.6]], '#a59c7e', sides)
  turned(k, 'painted', u, v, [[0.31, foot + 0.6], [0.308, foot + 1.3], [0.29, foot + 2.3], [0.26, top - 0.42]], '#b3a07f', sides)
  turned(k, 'painted', u, v, [[0.285, top - 0.42], [0.285, top - 0.37], [0.262, top - 0.36], [0.262, top - 0.25], [0.35, top - 0.14]], PALE, sides)
  k.box(STONE, [u - 0.37, top - 0.14, v - 0.37], [u + 0.37, top, v + 0.37], PALE, '')
}

/** What the columns carry, and the ceiling of the market behind it. */
function beam(k: Kit, shaded: boolean) {
  const ring = [...OUTLINE]
  k.sweep(STONE, ring, [[0, HEADS], [0, HEADS + 0.24], [0.04, HEADS + 0.25], [0.04, BEAM - 0.06], [0.1, BEAM - 0.04], [0.19, BEAM + 0.04], [0.19, BEAM + 0.14], [0, LEDGE]], MOULD)
  const inner = offset(ring, -1)
  ring.forEach((a, i) => { // its underside, and the side that looks in
    const j = (i + 1) % 4
    facing(k, STONE, [[a[0], HEADS, a[1]], [ring[j][0], HEADS, ring[j][1]], [inner[j][0], HEADS, inner[j][1]], [inner[i][0], HEADS, inner[i][1]]], '#7a6448', [0, -1, 0])
    const W = wall(a, ring[j])
    facing(k, STONE, [[inner[i][0], HEADS, inner[i][1]], [inner[j][0], HEADS, inner[j][1]], [inner[j][0], BEAM, inner[j][1]], [inner[i][0], BEAM, inner[i][1]]], '#8d7350', [-W.facing[0], 0, -W.facing[1]])
  })
  const [a, b] = [HALF - 1, LONG - 1]
  facing(k, 'boards', [[-a, BEAM - 0.02, -b], [a, BEAM - 0.02, -b], [a, BEAM - 0.02, b], [-a, BEAM - 0.02, b]], '#8a745a', [0, -1, 0])
  if (k.fine) for (let v = -b + 0.5; v < b; v += 0.72) k.box('boards', [-a, BEAM - 0.24, v - 0.07], [a, BEAM - 0.02, v + 0.07], '#6d5942', 't')
  // the round stair in the middle, with a door to the square
  turned(k, STONE, 0, -1.5, [[1.5, FLOOR], [1.5, HEADS + 0.3], [1.5, BEAM]], shaded ? '#a58a63' : '#756248', k.fine ? 32 : 16)
  const W = wall([0.9, 0.12], [-0.9, 0.12])
  plate(k, STONE, W, block(0.25, FLOOR, 1.55, FLOOR + 2.5), [block(0.42, FLOOR + 0.02, 1.38, FLOOR + 2.3)], -0.5, 0.06, PALE, { edge: STAIN })
  k.face('painted', W, 0.42, 1.38, FLOOR, FLOOR + 2.3, -0.04, BOTTLE)
  if (k.fine) for (const [s0, s1] of [[0.5, 0.86], [0.94, 1.3]]) for (const [y0, y1] of [[0.25, 1], [1.15, 2.1]]) band(k, 'painted', W, block(s0 + 0.04, FLOOR + y0 + 0.04, s1 - 0.04, FLOOR + y1 - 0.04), block(s0, FLOOR + y0, s1, FLOOR + y1), -0.04, -0.01, '#2b4d3c', '#12271d')
  turned(k, 'gilt', 0.34, 0.13, [[0, FLOOR + 1.05], [0.035, FLOOR + 1.08], [0, FLOOR + 1.12]], '#c79a45', 6)
}

/** Glass behind a window's stone, its bars, and the frame that holds them. */
function light(k: Kit, W: Wall, s: number, w: number, y0: number, y1: number, nx: number, ny: number, round = false) {
  k.pane(W, s - w / 2, s + w / 2, y0, round ? y1 + w / 2 : y1, -0.24, { nx, ny, floor: 1, type: 1 })
  if (!round) return
  const [out, inn] = [arched(s, w, y0, y1, 12).slice(2), arched(s, w - 0.16, y0, y1, 12).slice(2)]
  out.slice(1).forEach((b, i) => facing(k, 'white', [W.at(...out[i], -0.2), W.at(...b, -0.2), W.at(...inn[i + 1], -0.2), W.at(...inn[i], -0.2)], '#dedbd0', [W.facing[0], 0, W.facing[1]]))
  if (k.fine) for (const a of [0.25, 0.5, 0.75]) { // bars like the ribs of a fan
    const [c, n] = [Math.cos(a * Math.PI), Math.sin(a * Math.PI)]
    const at = (r: number, d: number): Point => W.at(s + c * r - n * d, y1 + n * r + c * d, -0.21)
    facing(k, 'white', [at(0.05, -0.018), at(w / 2, -0.018), at(w / 2, 0.018), at(0.05, 0.018)], '#dedbd0', [W.facing[0], 0, W.facing[1]])
  }
}

/** The end of the hall under its gable, with the window in three parts: of glass to the square, and built up in stone to the street. */
function gabled(k: Kit, W: Wall, glazed: boolean) {
  const m = W.length / 2
  const steps = k.fine ? 14 : 8
  const middle = arched(m, 1.2, SILL, SPRING, steps)
  const sides = [-1, 1].map((side) => block(m + side * 1.18 - 0.37, SILL, m + side * 1.18 + 0.37, HEAD))
  plate(k, STONE, W, block(0, LEDGE, W.length, CORNICE - 0.2), [middle, ...sides], -0.3, 0, HONEY, { edge: '#8f7350', bare: true })
  if (glazed) {
    light(k, W, m, 1.2, SILL, SPRING, 4, 6, true)
    for (const side of [-1, 1]) light(k, W, m + side * 1.18, 0.74, SILL, HEAD, 2, 4)
  } else k.face(STONE, W, m - 1.6, m + 1.6, SILL, SPRING + 0.65, -0.12, '#a68a62')
  // its mouldings: a sill on two brackets, flat columns, a ledge over the side lights and a round one over the middle
  k.block(STONE, W, m - 1.78, m + 1.78, SILL - 0.15, SILL, 0, 0.17, PALE)
  for (const s of [-1.55, 1.55]) k.block(STONE, W, m + s - 0.1, m + s + 0.1, SILL - 0.4, SILL - 0.15, 0, 0.12, PALE)
  for (const s of [-1.64, -0.71, 0.71, 1.64]) {
    k.block(STONE, W, m + s - 0.09, m + s + 0.09, SILL, HEAD, 0, 0.09, PALE, 'b')
    k.block(STONE, W, m + s - 0.13, m + s + 0.13, HEAD - 0.1, HEAD, 0, 0.13, PALE)
  }
  for (const s of [-1.18, 1.18]) {
    k.block(STONE, W, m + s - 0.58, m + s + 0.58, HEAD, HEAD + 0.14, 0, 0.11, PALE)
    k.block(STONE, W, m + s - 0.64, m + s + 0.64, HEAD + 0.14, HEAD + 0.24, 0, 0.2, PALE)
  }
  const bow = (w: number) => arched(m, w, SPRING - 0.01, SPRING, steps).slice(2)
  const [in_, out] = [bow(1.2), bow(1.62)]
  out.slice(1).forEach((b, i) => {
    const [p, q, r] = [in_[i], in_[i + 1], out[i]]
    const f: Point = [W.facing[0], 0, W.facing[1]]
    facing(k, STONE, [W.at(...p, 0.1), W.at(...q, 0.1), W.at(...b, 0.1), W.at(...r, 0.1)], PALE, f)
    facing(k, STONE, [W.at(...r, 0.1), W.at(...b, 0.1), W.at(...b, 0), W.at(...r, 0)], PALE, [W.way[0] * (b[0] - m), 1, W.way[1] * (b[0] - m)])
    facing(k, STONE, [W.at(...p, 0.1), W.at(...q, 0.1), W.at(...q, 0), W.at(...p, 0)], STAIN, [0, -1, 0])
  })
  plate(k, STONE, W, [[m - 0.1, SPRING + 0.56], [m + 0.1, SPRING + 0.56], [m + 0.15, SPRING + 0.9], [m - 0.15, SPRING + 0.9]], [], 0, 0.17, PALE) // the keystone
  if (glazed) { // an oval stone under it, left blank
    band(k, STONE, W, ellipse(m, 6.31, 0.44, 0.2), ellipse(m, 6.31, 0.52, 0.28), 0, 0.07, PALE, STAIN)
    plate(k, STONE, W, ellipse(m, 6.31, 0.44, 0.2), [], 0, 0.03, '#c0a780', { bare: true })
  }

  // the gable: its field, and stone mouldings along both its slopes
  const peak = CORNICE + HALF * PITCH
  const hole = glazed ? [] : [ellipse(m, CORNICE + 0.72, 0.38, 0.38, 14)]
  plate(k, STONE, W, [[0, CORNICE - 0.02], [W.length, CORNICE - 0.02], [m, peak]], hole, -0.2, 0, '#a18664', { edge: STAIN, bare: true })
  if (!glazed) {
    k.face('lead', W, m - 0.45, m + 0.45, CORNICE + 0.3, CORNICE + 1.14, -0.15, '#2a2d30')
    band(k, STONE, W, ellipse(m, CORNICE + 0.72, 0.38, 0.38, 14), ellipse(m, CORNICE + 0.72, 0.52, 0.52, 14), 0, 0.07, PALE, STAIN)
  } else shield(k, W, m, CORNICE + 0.06)
  for (const side of [-1, 1]) {
    const bar = (low: number, high: number, out: number, tone: string, edge = tone) => {
      const at = (x: number, lift: number): Spot => [m + side * x, CORNICE + (HALF + OUT - x) * PITCH + lift]
      plate(k, STONE, W, [at(HALF + OUT, low), at(0, low), at(0, high), at(HALF + OUT, high)], [], -0.2, out, tone, { edge })
    }
    bar(-0.34, -0.17, 0.12, STAIN)
    bar(-0.17, -0.03, 0.24, MOULD, STAIN)
    bar(-0.03, 0.15, OUT, PALE, MOULD)
    bar(0.15, 0.26, OUT + 0.08, MOULD)
  }
}

/** The carved shield in the gable: so weathered that nobody can say whose it was. */
function shield(k: Kit, W: Wall, m: number, y: number) {
  const grown = (w: number, h: number, up: number): Spot[] => [[0, 0], [0.55, 0.16], [0.9, 0.45], [1, 0.95], [0.72, 1], [0, 0.94], [-0.72, 1], [-1, 0.95], [-0.9, 0.45], [-0.55, 0.16]].map(([s, t]): Spot => [m + s * w, y + up + t * h])
  plate(k, STONE, W, grown(0.48, 1.08, 0.08), [], 0, 0.09, PALE, { edge: STAIN })
  plate(k, STONE, W, grown(0.36, 0.82, 0.22), [], 0.09, 0.14, '#a88d66', { edge: STAIN })
  if (!k.fine) return
  for (const [s, t, r] of [[-0.14, 0.78, 0.09], [0.15, 0.76, 0.08], [0, 0.55, 0.11], [-0.12, 0.44, 0.06], [0.13, 0.46, 0.06]] as const) {
    const [u, v] = W.spot(m + s, 0.06)
    turned(k, STONE, u, v, [[0, y + t - r], [r, y + t], [0, y + t + r]], '#b2966c', 7)
  }
}

/** A long side: three tall sashes, or what has been built up in the place of one. */
function side(k: Kit, W: Wall, blind: number) {
  const bays = [2.35, 5.5, 8.65]
  const [low, high] = [6.95, 9.05]
  k.front(STONE, W, LEDGE, CORNICE - 0.2, bays.filter((_, i) => i !== blind).map((s) => ({ s, w: 1.05, y0: low, y1: high, nx: 3, ny: 4, floor: 1, recess: 0.2, reveal: '#8f7350', sill: false })), HONEY)
  bays.forEach((s, i) => {
    band(k, STONE, W, block(s - 0.525, low, s + 0.525, high), block(s - 0.69, low - 0.14, s + 0.69, high + 0.17), 0, 0.06, PALE)
    k.block(STONE, W, s - 0.78, s + 0.78, low - 0.16, low, 0, 0.14, PALE)
    if (i === blind) k.face(STONE, W, s - 0.525, s + 0.525, low, high, 0.015, '#947c5c')
  })
}

/** Long and short stones up a corner, each a little apart from the next. */
function corners(k: Kit) {
  for (const su of [-1, 1]) for (const sv of [-1, 1]) for (let i = 0, y = LEDGE; y < EAVES - 0.1; i++, y += 0.415) {
    const [a, b] = i % 2 ? [0.62, 0.38] : [0.38, 0.62]
    const [u, v, o] = [su * HALF, sv * LONG, 0.055]
    const [us, vs] = [[u - su * a, u + su * o].sort((p, q) => p - q), [v - sv * b, v + sv * o].sort((p, q) => p - q)]
    k.box(STONE, [us[0], y + 0.02, vs[0]], [us[1], Math.min(EAVES - 0.05, y + 0.395), vs[1]], ['#ad9677', '#a28b6b', '#b09c7e'][i % 3], k.fine ? '' : 'bt')
  }
}

function roof(k: Kit) {
  k.sweep(STONE, OUTLINE, [[0, EAVES - 0.06], [0.07, EAVES], [0.07, EAVES + 0.1], [0.2, EAVES + 0.17], [0.3, EAVES + 0.2], [0.3, EAVES + 0.3], [OUT, EAVES + 0.38], [OUT, CORNICE], [0, CORNICE + 0.03]], MOULD)
  const end = LONG + OUT - 0.1
  for (const s of [-1, 1]) {
    const low: Spot = [s * (HALF + OUT + 0.06), CORNICE]
    const way: Point = [s * PITCH, 1, 0]
    facing(k, 'slate', [[low[0], low[1], -end], [low[0], low[1], end], [0, RIDGE, end], [0, RIDGE, -end]], SLATE, way, [[-end, 0], [end, 0], [end, 5.4], [-end, 5.4]])
    // a gutter along the eaves
    k.sweep('iron', s > 0 ? [[HALF + OUT, -end], [HALF + OUT, end]] : [[-HALF - OUT, end], [-HALF - OUT, -end]], [[0, CORNICE - 0.1], [0.12, CORNICE - 0.06], [0.12, CORNICE + 0.05], [0.03, CORNICE + 0.05]], IRON, false)
    facing(k, 'lead', [[s * 0.16, RIDGE - 0.03, -end], [s * 0.16, RIDGE - 0.03, end], [0, RIDGE + 0.1, end], [0, RIDGE + 0.1, -end]], '#85898c', way)
  }
  // rain pipes at the corners of the front
  for (const s of [-1, 1]) {
    const [u, v] = [s * (HALF + 0.09), LONG - 0.95]
    turned(k, 'iron', u, v, [[0.05, lie(u, v) - 0.2], [0.05, CORNICE - 0.5]], IRON, 7)
    k.box('iron', [u - 0.13, CORNICE - 0.75, v - 0.13], [u + 0.13, CORNICE - 0.48, v + 0.13], IRON, '')
    for (const y of [1.6, 3.6, 5.4, 7.6]) turned(k, 'iron', u, v, [[0.05, y], [0.075, y + 0.02], [0.075, y + 0.1], [0.05, y + 0.12]], IRON, 7)
  }
}

/** The hall itself, without the turret on its ridge. */
export function hall({ k, detail }: Work) {
  k.group = 'own hall'
  const sides = detail.garden === 'whole' ? 20 : detail.shadows ? 12 : 9
  floor(k)
  for (const u of [-1, 1]) for (const v of [-1, 1]) pier(k, u * (HALF - PIER / 2), v * (LONG - PIER / 2))
  const fronts = [-2.83, -0.95, 0.95, 2.83]
  for (const v of [LONG - 0.5, 0.5 - LONG]) for (const u of fronts) column(k, u, v, sides)
  for (const u of [HALF - 0.5, 0.5 - HALF]) for (const v of [-3.8, -1.9, 0, 1.9, 3.8]) column(k, u, v, sides)
  beam(k, detail.shadows !== false)
  gabled(k, wall([HALF, LONG], [-HALF, LONG]), true)
  gabled(k, wall([-HALF, -LONG], [HALF, -LONG]), false)
  side(k, wall([HALF, -LONG], [HALF, LONG]), 0)
  side(k, wall([-HALF, LONG], [-HALF, -LONG]), -1)
  corners(k)
  roof(k)
}

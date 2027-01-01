import type { Faces, Point, Spot } from '../../kit/building/Faces'
import { type Kit, offset } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { ATTIC, BAY, COLOURS, CORNICE, FLANK, floor, MIDDLE, NORTH, OUTER, SOUTH, SUNK, TOWER, WEST, WING } from './measures'
import { balcony, band, bow, bowed, canted, casement, facets, fan, frame, isClose, lineOf, onWall, pair, setDown } from './parts'

const { brick, rubbed, band: BAND, stone, iron } = COLOURS
const FOOT = -SUNK - 0.2
const BROWN = '#8a5a44'

/** Every balcony of one shape, and where it hangs. */
type Hung = Record<'bay' | 'flat' | 'bow' | 'long', Stand[]>

/** A window bay of the main front: canted from the first floor to the third, flat above, a tall window beside it, and iron on every floor. */
function flank(k: Kit, W: Wall, s: number, hung: Hung, openings: Opening[], round: boolean) {
  const plan = round ? bowed(s, 2.5, 0.95, k.fine ? 7 : 5) : canted(s, 2.5, 0.9)
  const sides = facets(W, plan)
  const [y0, y1] = [floor(1), floor(4)]
  sides.forEach((F, i) => {
    const middle = round ? Math.abs(i - (sides.length - 1) / 2) < 2 : i === 1
    const list: Opening[] = []
    for (let f = 1; f < 4; f++) {
      const y = floor(f)
      if (round) { if (middle) list.push(casement(F.length / 2, F.length - 0.16, y + 0.3, y + 2.85, { nx: 1, floor: f, recess: 0.12, sill: false })) }
      else if (middle) list.push(...pair(F.length / 2, y, { w: 0.64, gap: 0.09, low: 0.3, floor: f, recess: 0.12 }))
      else list.push(casement(F.length / 2, F.length - 0.34, y + 0.3, y + 2.85, { floor: f, recess: 0.12 }))
    }
    k.front('brick', F, y0, y1, list, brick)
    if (k.fine) for (let f = 1; f < 4; f++) k.face('rubbed', F, 0, F.length, floor(f) + 2.87, floor(f) + 3.12, 0.02, rubbed)
  })
  for (const f of [2, 3]) band(k, plan.map(([a, o]) => W.spot(a, o)), floor(f) - 0.05, { out: 0.07, high: 0.22 })
  // under it a moulded foot, and on it a floor of lead
  k.sweep('rubbed', plan.map(([a, o]) => W.spot(a, o)), [[-0.75, y0 - 0.95], [-0.42, y0 - 0.6], [-0.3, y0 - 0.55], [-0.06, y0 - 0.16], [0.07, y0 - 0.1], [0.07, y0 + 0.08], [0, y0 + 0.14]], BAND, false)
  band(k, plan.map(([a, o]) => W.spot(a, o)), y1 - 0.02, { out: 0.16 })
  k.cap('lead', plan.map(([a, o]) => W.spot(a, o)), y1 + 0.1, COLOURS.lead)
  for (let f = 1; f < 4; f++) hung.bay.push(onWall(W, s, floor(f) + 0.12))
  hung.bay.push(onWall(W, s, y1 + 0.16))
  // the two flat storeys over it
  for (const f of [4, 5]) {
    openings.push(...pair(s, floor(f), { w: 0.8, gap: 0.14, low: f === 4 ? 0.2 : 0.4, floor: f }))
    frame(k, W, s, 1.74, floor(f) + 0.2, floor(f) + 2.85)
    fan(k, W, s, 1.9, floor(f) + 2.88, { rise: f === 5 ? 0.3 : 0.1 })
  }
  hung.flat.push(onWall(W, s, floor(5) + 0.05))
}

/** The tall window beside a bay, on every floor, in a frame of its own. */
function beside(k: Kit, W: Wall, s: number, openings: Opening[]) {
  for (let f = 1; f < 6; f++) {
    openings.push(casement(s, 0.74, floor(f) + 0.55, floor(f) + 2.8, { floor: f }))
    if (k.fine || f === 1) fan(k, W, s, 0.9, floor(f) + 2.83, { high: 0.3, rise: f === 5 ? 0.22 : 0.05 })
    if (k.fine) k.block('rubbed', W, s - 0.55, s + 0.55, floor(f) + 0.18, floor(f) + 0.38, 0, 0.06, rubbed)
  }
}

/** A great window of the ground floor in the brick: a white frame under a flat arch. */
function great(k: Kit, W: Wall, s: number, openings: Opening[], w = 2.1) {
  openings.push(casement(s, w, 0.95, 3.85, { nx: 4, ny: 3, floor: 0, recess: 0.26 }))
  fan(k, W, s, w + 0.1, 3.9, { rise: 0.06, high: 0.36 })
  frame(k, W, s, w, 0.8, 3.9, { wide: 0.2, out: 0.06 })
}

/** The foot of a front: a plinth of dark stone that goes down into the area. */
const plinth = (k: Kit, W: Wall, s0 = 0, s1 = W.length, colour = '#8d8474') => {
  k.face('ashlar', W, s0, s1, FOOT, 0.1, 0.06, '#8f887b')
  k.block('ashlar', W, s0, s1, 0.1, 0.55, 0, 0.12, colour)
}

function mainFront(k: Kit, hung: Hung) {
  const left = TOWER.middle[0] + 2.9
  const W = wall([left, NORTH], [WING, NORTH])
  const at = (u: number) => u - left
  const openings: Opening[] = []
  FLANK.forEach((from, side) => {
    for (let i = 0; i < 4; i++) {
      const s = at(from + 1.35 + i * BAY)
      const outermost = side ? i === 3 : i === 0
      flank(k, W, s, hung, openings, outermost)
      beside(k, W, s + 2.08, openings)
      great(k, W, s, openings)
    }
  })
  // the outer bay answers the tower: one wide bow through every floor
  const s = at(OUTER + 3.4)
  great(k, W, s, openings, 2.4)
  bows(k, W, s, 3.1, 0.85, 1, 6, hung.long)
  for (const d of [-2.45, 2.45]) for (let f = 1; f < 6; f++) {
    openings.push(casement(s + d, 0.66, floor(f) + 0.55, floor(f) + 2.75, { floor: f }))
    if (k.fine) fan(k, W, s + d, 0.8, floor(f) + 2.78, { high: 0.26, rise: 0.05 })
  }
  const [a, b] = [at(MIDDLE.from), at(MIDDLE.to)]
  k.front('brick', W, 0.1, CORNICE, openings.filter(({ s: each }) => each < a), brick, 0, 0, a)
  k.front('brick', W, 0.1, CORNICE, openings.filter(({ s: each }) => each > b), brick, 0, b, W.length)
  plinth(k, W, 0, a)
  plinth(k, W, b, W.length)
  for (const [from, to] of [[0, a], [b, W.length]]) {
    const line = lineOf(W, from, to)
    band(k, line, floor(1) - 0.02, { out: 0.18, high: 0.42 })
    band(k, line, floor(4) - 0.05)
    k.sweep('brick', line, [[0, CORNICE - 0.8], [0.12, CORNICE - 0.7], [0.12, CORNICE - 0.45], [0.38, CORNICE - 0.2], [0.44, CORNICE], [0.44, CORNICE + 0.14], [-0.3, CORNICE + 0.2]], BAND, false)
    if (k.fine) for (let d = from + 0.3; d < to - 0.2; d += 0.52) k.block('rubbed', W, d - 0.1, d + 0.1, CORNICE - 0.47, CORNICE - 0.2, 0.1, 0.28, rubbed, 't')
  }
  middle(k, hung)
}

/** A column of round bays one over another from floor to floor, each with its balcony. */
function bows(k: Kit, W: Wall, s: number, wide: number, out: number, from: number, to: number, balconies: Stand[]) {
  const plan = bowed(s, wide, out, k.fine ? 7 : 5)
  const line = plan.map(([along, o]) => W.spot(along, o))
  facets(W, plan).forEach((F, i, all) => {
    const glazed = Math.abs(i - (all.length - 1) / 2) < (all.length > 5 ? 2.5 : 1.5)
    const list = glazed ? Array.from({ length: to - from }, (_, n) => casement(F.length / 2, F.length - 0.14, floor(from + n) + 0.3, floor(from + n) + 2.8, { nx: 1, floor: from + n, recess: 0.1, sill: false })) : []
    k.front('brick', F, floor(from), floor(to), list, brick)
    if (k.fine) for (let f = from; f < to; f++) k.face('rubbed', F, 0, F.length, floor(f) + 2.82, floor(f) + 3.1, 0.02, rubbed)
  })
  for (let f = from + 1; f < to; f++) band(k, line, floor(f) - 0.05, { out: 0.06, high: 0.22 })
  band(k, line, floor(to) - 0.05, { out: 0.2, high: 0.4 })
  k.cap('lead', line, floor(to) + 0.08, COLOURS.lead)
  for (let f = from; f < to; f++) balconies.push(onWall(W, s, floor(f) + 0.12))
  if (to < 7) balconies.push(onWall(W, s, floor(to) + 0.12))
}

/** The middle of the main front: three bays under a steep gable, a deep round arch in it, and two storeys of pale stone round the door. */
function middle(k: Kit, hung: Hung) {
  const { from, to, out, peak } = MIDDLE
  const v = NORTH - out
  const W = wall([from, v], [to, v])
  const L = W.length
  const m = L / 2
  const [half, spring, low, top] = [1.55, floor(4) + 1.35, floor(3), floor(5)]
  const sides = [1.75, L - 1.75]
  const openings: Opening[] = []
  for (const s of sides) for (let f = 2; f < 6; f++) {
    openings.push(...pair(s, floor(f) + (f === 2 ? 0.5 : 0), { w: 0.78, low: 0.35, high: f === 2 ? 2.6 : 2.85, floor: f }))
    frame(k, W, s, 1.74, floor(f) + 0.3 + (f === 2 ? 0.5 : 0), floor(f) + 2.85 + (f === 2 ? 0.25 : 0))
    fan(k, W, s, 1.9, floor(f) + 2.88 + (f === 2 ? 0.25 : 0), { rise: f === 5 ? 0.34 : 0.08 })
    if (f > 2) hung.flat.push(onWall(W, s, floor(f) + 0.05))
  }
  const centre = [...pair(m, floor(2) + 0.5, { w: 0.9, low: 0.35, high: 2.6, floor: 2 }), ...pair(m, floor(5), { w: 0.9, low: 0.35, floor: 5 })]
  const [a, b] = [m - half, m + half]
  const under = floor(1) + 3.55
  k.front('brick', W, under, CORNICE, openings.filter(({ s }) => s < a), brick, 0, 0, a)
  k.front('brick', W, under, CORNICE, openings.filter(({ s }) => s > b), brick, 0, b, L)
  k.front('brick', W, under, low, centre.slice(0, 2), brick, 0, a, b)
  k.front('brick', W, top, CORNICE, centre.slice(2), brick, 0, a, b)
  arched(k, W, m, half, low, spring, top)
  frame(k, W, m, 1.96, floor(5) + 0.3, floor(5) + 2.85)
  fan(k, W, m, 2.1, floor(5) + 2.88, { rise: 0.34 })
  hung.bay.push(onWall(W, m, low + 0.06))
  hung.flat.push(onWall(W, m, floor(5) + 0.05))
  for (const [p, q] of [[[from, NORTH + 1], [from, v]], [[to, v], [to, NORTH + 1]]] as [Spot, Spot][]) k.front('brick', wall(p, q), under, CORNICE, [], brick)
  const line: Spot[] = [[from, NORTH], [from, v], [to, v], [to, NORTH]]
  band(k, line, floor(4) - 0.05)
  band(k, line, CORNICE - 0.05, { out: 0.26, high: 0.5 })
  gable(k, W, peak)
  porch(k, W)
}

/** A round arch as deep as a room's wall, over two storeys, with windows at its back. */
function arched(k: Kit, W: Wall, m: number, half: number, low: number, spring: number, top: number) {
  const DEEP = 1.1
  const N = k.fine ? 14 : 8
  const at = (t: number, by: number, out: number): Point => W.at(m - Math.cos(t) * by, spring + Math.sin(t) * by, out)
  for (let i = 0; i < N; i++) {
    const [t0, t1] = [i / N * Math.PI, (i + 1) / N * Math.PI]
    // the wall over the arch, its stones, and the underside of it
    const [s0, s1] = [m - Math.cos(t0) * half, m - Math.cos(t1) * half]
    k.quad('brick', at(t1, half, 0), at(t0, half, 0), W.at(s0, top, 0), W.at(s1, top, 0), brick, [[-s1, spring + Math.sin(t1) * half], [-s0, spring + Math.sin(t0) * half], [-s0, top], [-s1, top]])
    k.quad('rubbed', at(t1, half - 0.01, 0.06), at(t0, half - 0.01, 0.06), at(t0, half + 0.34, 0.06), at(t1, half + 0.34, 0.06), rubbed)
    k.quad('rubbed', at(t1, half + 0.34, 0.06), at(t0, half + 0.34, 0.06), at(t0, half + 0.34, 0), at(t1, half + 0.34, 0), BAND)
    k.quad('rubbed', at(t1, half, -DEEP), at(t0, half, -DEEP), at(t0, half - 0.01, 0.06), at(t1, half - 0.01, 0.06), '#8c5340')
  }
  for (const side of [-1, 1]) { // its jambs
    const s = m + side * half
    const [p, q] = side < 0 ? [-DEEP, 0.06] : [0.06, -DEEP]
    k.quad('brick', W.at(s, low, p), W.at(s, low, q), W.at(s, spring, q), W.at(s, spring, p), '#8c5340')
    k.block('rubbed', W, s + Math.min(0, side * 0.34), s + Math.max(0, side * 0.34), low, spring, 0, 0.06, rubbed)
  }
  const back = [...pair(m, low, { w: 1.1, low: 0.15, floor: 3 }), ...pair(m, floor(4), { w: 1.1, low: 0.3, high: 2.2, floor: 4, nx: 2, ny: 3 })]
  k.front('brick', W, low, top, back, '#8c5340', -DEEP, m - half, m + half)
  k.face('rubbed', W, m - half, m + half, floor(4) - 0.25, floor(4) + 0.1, -DEEP + 0.08, rubbed)
  k.quad('painted', W.at(m + half, low + 0.05, 0.1), W.at(m - half, low + 0.05, 0.1), W.at(m - half, low + 0.05, -DEEP), W.at(m + half, low + 0.05, -DEEP), '#8d8278')
}

/** Half the outline of the gable, from its foot to its top: how far from the middle, and how high over the cornice. Shoulders, a long scroll, a step, a short scroll, and a small pediment. */
function outline(steps: number, high: number): Spot[] {
  /** A hollow curve that begins level and ends upright. */
  const scroll = ([d0, h0]: Spot, [d1, h1]: Spot) => Array.from({ length: steps + 1 }, (_, i): Spot => {
    const t = i / steps * Math.PI / 2
    return [d0 + (d1 - d0) * Math.sin(t), h0 + (h1 - h0) * (1 - Math.cos(t))]
  })
  return [[5.1, 0], [5.1, 1.25], [4.55, 1.25], ...scroll([4.4, 1.5], [3.05, 3.75]), [2.75, 3.75], ...scroll([2.7, 3.95], [1.7, 5.35]), [1.7, 5.6], [0, high]]
}

/** The gable over the middle, in the Dutch taste of its day: scrolls of brick under a broad coping, bands of stone, a tall pair of windows and a round one. */
function gable(k: Kit, W: Wall, peak: number) {
  const m = W.length / 2
  const y = CORNICE
  const BACK = -0.45
  const half = outline(k.fine ? 7 : 3, peak - y)
  const edge = [...half.map(([d, h]): Spot => [m - d, y + h]), ...half.slice(0, -1).reverse().map(([d, h]): Spot => [m + d, y + h])]
  const rim = offset(edge, -0.2, false)
  const at = ([s, h]: Spot, out: number) => W.at(s, h, out)
  for (let i = 0; i + 1 < edge.length; i++) {
    const [a, b, p, q] = [edge[i], edge[i + 1], rim[i], rim[i + 1]]
    if (b[0] - a[0] > 0.01) {
      k.quad('brick', W.at(b[0], y, 0), W.at(a[0], y, 0), at(a, 0), at(b, 0), brick, [[-b[0], y], [-a[0], y], [-a[0], a[1]], [-b[0], b[1]]])
      k.quad('brick', W.at(a[0], y, BACK), W.at(b[0], y, BACK), at(b, BACK), at(a, BACK), BROWN, [[a[0], y], [b[0], y], [b[0], b[1]], [a[0], a[1]]])
    }
    // the coping: its face, its top, and what shows of it from under and behind
    k.quad('ashlar', at(b, 0.16), at(a, 0.16), at(p, 0.16), at(q, 0.16), stone)
    k.quad('ashlar', at(q, 0.16), at(p, 0.16), at(p, BACK - 0.1), at(q, BACK - 0.1), stone)
    k.quad('ashlar', at(a, 0.16), at(b, 0.16), at(b, 0), at(a, 0), '#a89f8f')
    k.quad('ashlar', at(a, BACK - 0.1), at(b, BACK - 0.1), at(q, BACK - 0.1), at(p, BACK - 0.1), stone)
  }
  // bands of stone from edge to edge, which stop short of the windows
  const wide = (h: number) => half.reduce((most, [d, up], i) => (i && half[i - 1][1] <= h && up >= h ? half[i - 1][0] + (d - half[i - 1][0]) * (up === half[i - 1][1] ? 0 : (h - half[i - 1][1]) / (up - half[i - 1][1])) : most), half[0][0])
  const bands: [number, number][] = k.fine ? [[0.5, 1.3], [1.4, 1.3], [2.3, 1.3], [3.72, 0], [5.42, 0]] : [[1.3, 1.3], [3.72, 0], [5.42, 0]]
  for (const [h, clear] of bands) {
    const d = Math.min(wide(h), wide(h + 0.2))
    if (clear) for (const side of [-1, 1]) k.block('ashlar', W, m + Math.min(side * d, side * clear), m + Math.max(side * d, side * clear), y + h, y + h + 0.2, 0, 0.05, stone)
    else k.block('ashlar', W, m - d, m + d, y + h, y + h + 0.22, 0, 0.1, stone)
  }
  // a tall pair of windows lies on the brick, in a frame that stands out
  const [y0, y1] = [y + 0.62, y + 2.75]
  for (const o of pair(m, y, { w: 0.86, low: 0.62, high: 2.75 })) k.pane(W, o.s - o.w / 2, o.s + o.w / 2, o.y0, o.y1, 0.03, { nx: 2, ny: 4, floor: 0 })
  k.block('ashlar', W, m - 0.08, m + 0.08, y0, y1, 0, 0.1, stone)
  for (const side of [-1, 1]) k.block('ashlar', W, m + side * 1.06 - 0.12, m + side * 1.06 + 0.12, y0, y1, 0, 0.14, stone)
  k.block('ashlar', W, m - 1.3, m + 1.3, y0 - 0.18, y0, 0, 0.24, stone)
  fan(k, W, m, 2.2, y1 + 0.02, { rise: 0.34, out: 0.1 })
  // the round one: dark glass in a ring of stone
  const N = k.fine ? 18 : 8
  const round = (i: number, r: number, out: number) => W.at(m + Math.cos(i / N * Math.PI * 2) * r, y + 4.62 + Math.sin(i / N * Math.PI * 2) * r, out)
  for (let i = 0; i < N; i++) {
    k.quad('ashlar', round(i, 0.36, 0.1), round(i, 0.56, 0.1), round(i + 1, 0.56, 0.1), round(i + 1, 0.36, 0.1), stone)
    k.quad('ashlar', round(i, 0.56, 0.1), round(i, 0.56, 0), round(i + 1, 0.56, 0), round(i + 1, 0.56, 0.1), '#b9b1a1')
    k.tri('lit', W.at(m, y + 4.62, 0.03), round(i + 1, 0.36, 0.03), round(i, 0.36, 0.03), '#8c6a3c')
  }
  if (k.fine) for (const [a, b, c, d] of [[-0.02, 0.02, -0.36, 0.36], [-0.36, 0.36, -0.02, 0.02]]) k.block('painted', W, m + a, m + b, y + 4.62 + c, y + 4.62 + d, 0.03, 0.07, COLOURS.frames)
  // where a scroll begins it is rolled up
  for (const side of [-1, 1]) for (const [d, h, r] of [[4.5, 1.62, 0.34], [2.72, 4.02, 0.24]] as const) {
    const n = k.fine ? 14 : 6
    const disc = (i: number, by: number, out: number) => W.at(m + side * d + Math.cos(i / n * Math.PI * 2) * by, y + h + Math.sin(i / n * Math.PI * 2) * by, out)
    for (let i = 0; i < n; i++) {
      k.quad('ashlar', disc(i, r * 0.5, 0.26), disc(i, r, 0.2), disc(i + 1, r, 0.2), disc(i + 1, r * 0.5, 0.26), stone)
      k.quad('ashlar', disc(i, r, 0.2), disc(i, r, BACK), disc(i + 1, r, BACK), disc(i + 1, r, 0.2), '#bfb7a6')
      k.tri('ashlar', W.at(m + side * d, y + h, 0.2), disc(i + 1, r * 0.5, 0.26), disc(i, r * 0.5, 0.26), '#a89f8f')
    }
  }
  // a small roof runs back from it into the slates
  const [eaves, ridge, reach] = [ATTIC, peak - 0.9, -4.4]
  for (const side of [-1, 1]) {
    const s = m + side * 2.95
    const roof = [W.at(s, eaves, BACK), W.at(s, eaves, reach), W.at(m, ridge, reach), W.at(m, ridge, BACK)]
    const foot = [W.at(s, y, BACK), W.at(s, y, reach), W.at(s, eaves, reach), W.at(s, eaves, BACK)]
    k.quad('slate', ...(side < 0 ? [roof[1], roof[0], roof[3], roof[2]] : roof) as [Point, Point, Point, Point], COLOURS.slate)
    k.quad('brick', ...(side < 0 ? [foot[1], foot[0], foot[3], foot[2]] : foot) as [Point, Point, Point, Point], BROWN)
  }
  const [u, v] = W.spot(m, -0.2)
  k.lathe('ashlar', u, v, [[0.32, peak], [0.32, peak + 0.2], [0.14, peak + 0.35], [0.3, peak + 0.7], [0.24, peak + 0.95], [0, peak + 1.25]], stone, 8)
  for (const d of [-4.82, 4.82]) {
    const [p, q] = W.spot(m + d, -0.2)
    k.lathe('ashlar', p, q, [[0.26, y + 1.4], [0.26, y + 1.6], [0.12, y + 1.75], [0.24, y + 2.05], [0, y + 2.45]], stone, 8)
  }
}

/** The way in: pale stone two storeys high on a foot of black granite, three openings, and a small canopy like a shell over the revolving door. */
function porch(k: Kit, W: Wall) {
  const L = W.length
  const m = L / 2
  const [OUT, top] = [0.35, floor(1) + 3.55]
  const P = wall(W.spot(0, OUT), W.spot(L, OUT))
  const [sides, y1] = [[1.75, L - 1.75], 3.5]
  const low: Opening[] = sides.map((s) => ({ s, w: 1.9, y0: 0.9, y1, nx: 3, ny: 3, floor: 0, recess: 0.3, sill: false }))
  const upper: Opening[] = [...sides, m].map((s, i) => ({ s, w: i < 2 ? 1.8 : 2.1, y0: floor(1) + 0.55, y1: floor(1) + 2.85, nx: 3, ny: 4, floor: 0, recess: 0.28 }))
  const was = k.trim
  k.trim = { finish: 'ashlar', colour: stone, reveal: '#b9b1a1' }
  k.front('ashlar', P, 0.5, top, [...low, { s: m, w: 2.9, y0: 0.5, y1: 3.3, nx: 1, ny: 1, type: GLAZING.timber, dark: true, recess: 1.2, sill: false }, ...upper], stone)
  k.trim = was
  for (const [a, b] of [[0, m - 1.45], [m + 1.45, L]]) k.block('gloss', P, a, b, -0.05, 0.56, -0.3, 0.06, COLOURS.granite)
  k.face('ashlar', P, 0, L, FOOT, -0.02, 0, '#8f887b')
  for (const [p, q] of [[W.spot(0, -0.6), P.spot(0)], [P.spot(L), W.spot(L, -0.6)]] as [Spot, Spot][]) k.front('ashlar', wall(p, q), -0.1, top, [], stone)
  const line: Spot[] = [W.spot(0, -0.6), P.spot(0), P.spot(L), W.spot(L, -0.6)]
  k.sweep('ashlar', line, [[0, floor(1) - 0.3], [0.16, floor(1) - 0.16], [0.16, floor(1) + 0.06], [0, floor(1) + 0.14]], stone, false)
  k.sweep('ashlar', line, [[0, top - 0.5], [0.1, top - 0.42], [0.14, top - 0.16], [0.4, top], [0.44, top + 0.16], [0, top + 0.22]], stone, false)
  k.cap('lead', [W.spot(0, 0), P.spot(0), P.spot(L), W.spot(L, 0)], top + 0.2, COLOURS.lead)
  // flat columns between the openings, and a panel over each of the side windows
  for (const s of [0.34, 3.16, L - 3.16, L - 0.34]) {
    k.block('ashlar', P, s - 0.24, s + 0.24, 0.56, floor(1) - 0.3, 0, 0.1, stone)
    k.block('ashlar', P, s - 0.24, s + 0.24, floor(1) + 0.14, top - 0.5, 0, 0.1, stone)
  }
  for (const each of upper) for (const side of [-1, 1]) k.block('ashlar', P, each.s + side * (each.w / 2 + 0.07) - 0.07, each.s + side * (each.w / 2 + 0.07) + 0.07, each.y0, each.y1 + 0.14, 0, 0.07, stone)
  revolving(k, P, m)
  shell(k, P, m)
  for (const side of [-1, 1]) { // a lantern on a bracket on either side of the door
    const s = m + side * LANTERN
    k.block('iron', P, s - 0.03, s + 0.03, 3.02, 3.08, 0.1, 0.5, iron)
    k.block('iron', P, s - 0.1, s + 0.1, 2.72, 3.12, 0.1, 0.13, iron)
    const [u, v] = P.spot(s, 0.46)
    k.lathe('iron', u, v, [[0.05, 2.3], [0.13, 2.36], [0.13, 2.4]], iron, 6)
    k.lathe('lit', u, v, [[0.12, 2.4], [0.19, 2.86]], '#ffe2b0', 6)
    k.lathe('iron', u, v, [[0.22, 2.86], [0.18, 2.94], [0.05, 3.06], [0, 3.16]], iron, 6)
  }
}
const LANTERN = 1.78

/** A revolving door of dark mahogany in a curved case, with lit glass, and a narrow door on either side. */
function revolving(k: Kit, P: Wall, m: number) {
  const back = -1.15
  k.face('lit', P, m - 1.45, m + 1.45, 0, 3.3, back, '#c98b45')
  k.quad('paving', P.at(m + 1.45, 0.02, 0.3), P.at(m - 1.45, 0.02, 0.3), P.at(m - 1.45, 0.02, back), P.at(m + 1.45, 0.02, back), '#8f8a80')
  const wood = COLOURS.mahogany
  for (const side of [-1, 1]) {
    const s = m + side * 1.45
    const [p, q] = side < 0 ? [back, 0] : [0, back]
    k.quad('ashlar', P.at(s, 0, p), P.at(s, 0, q), P.at(s, 0.5, q), P.at(s, 0.5, p), stone)
  }
  const plan = bowed(m, 2.1, 0.62, 6)
  facets(P, plan).forEach((F, i) => { // the curved case: glass in thin frames over a wooden foot
    const open = i === 2 || i === 3
    const y = (low: number, high: number, out: number, finish: string, colour: string) => k.face(finish, F, 0, F.length, low, high, out + back + 0.35, colour)
    y(2.62, 3.3, 0, 'gloss', wood)
    if (open) return
    y(0, 0.5, 0, 'gloss', wood)
    y(0.5, 2.62, -0.02, 'lit', '#a9702f')
    for (const s of [0, F.length]) k.block('gloss', F, s - 0.05, s + 0.05, 0, 2.62, back + 0.2, back + 0.38, wood)
  })
  for (const [turn, high] of [[0.5, 2.55], [-0.75, 2.55]] as const) { // two of its wings
    const at = (r: number, y: number): Point => P.at(m + Math.sin(turn) * r, y, back + 0.45 + Math.cos(turn) * r)
    for (const [r0, r1, y0, y1, finish, colour] of [[0, 0.72, 0.05, 0.45, 'gloss', wood], [0, 0.72, 2.3, high, 'gloss', wood], [0.64, 0.72, 0.45, 2.3, 'gloss', wood], [0, 0.08, 0.45, 2.3, 'gloss', wood]] as const) k.quad(finish, at(r1, y0), at(r0, y0), at(r0, y1), at(r1, y1), colour)
  }
  for (const side of [-1, 1]) {
    k.block('gloss', P, m + side * 1.25 - 0.2, m + side * 1.25 + 0.2, 0, 3.3, back, back + 0.4, wood)
    k.face('lit', P, m + side * 1.25 - 0.12, m + side * 1.25 + 0.12, 0.7, 2.6, back + 0.42, '#b67a38')
  }
  k.block('gilt', P, m - 0.03, m + 0.03, 0.9, 1.35, -0.16, -0.12, COLOURS.gilt)
}

/** The canopy: a shell of pale metal with seven scallops, lit from within. */
function shell(k: Kit, P: Wall, m: number) {
  const N = k.fine ? 28 : 14
  const rim = Array.from({ length: N + 1 }, (_, i): Spot => {
    const t = i / N * Math.PI
    const wave = 1 + 0.07 * Math.abs(Math.sin(t * 3.5))
    return [m - Math.cos(t) * 1.6 * wave, 0.25 + Math.sin(t) * 1.4 * wave]
  })
  const at = ([s, out]: Spot, y: number, by = 1): Point => P.at(m + (s - m) * by, y, out * by)
  const [low, high] = [3.28, 3.62]
  for (let i = 0; i < N; i++) {
    const [a, b] = [rim[i], rim[i + 1]]
    k.quad('painted', at(b, low), at(a, low), at(a, high), at(b, high), '#d8d2c2')
    k.quad('gilt', at(b, high, 1.01), at(a, high, 1.01), at(a, high + 0.07, 1.01), at(b, high + 0.07, 1.01), COLOURS.gilt)
    k.quad('seamed', at(b, high + 0.07), at(a, high + 0.07), at(a, high + 0.42, 0.25), at(b, high + 0.42, 0.25), '#8e938f')
    k.quad('lit', at(a, low), at(b, low), at(b, low + 0.06, 0.16), at(a, low + 0.06, 0.16), '#ffdca4')
  }
}

/** The front on Davies Street: plain brick by the tower, two canted bays, a taller part, and a quiet end of brown brick. */
function sideFront(k: Kit, hung: Hung) {
  const end = TOWER.middle[1] + 2.9
  const W = wall([WEST, SOUTH], [WEST, end])
  const at = (v: number) => SOUTH - v
  const openings: Opening[] = []
  const brown: Opening[] = []
  const split = at(13.4)
  for (const v of [-13.6, -9.9, -6.4]) for (let f = 0; f < 6; f++) { // small windows in pairs
    openings.push(...pair(at(v), floor(f) + (f ? 0 : 0.5), { w: 0.56, gap: 0.12, low: 0.95, high: 2.65, floor: f, ny: 3 }))
    if (k.fine) fan(k, W, at(v), 1.34, floor(f) + (f ? 0 : 0.5) + 2.68, { high: 0.26, rise: 0.05 })
  }
  for (const v of [-1.6, 3.4]) {
    const s = at(v)
    flank(k, W, s, hung, openings, false)
    great(k, W, s, openings)
  }
  for (const v of [0.9, 6.1, 10.9]) beside(k, W, at(v), openings)
  for (const v of [8.5]) for (let f = 1; f < 6; f++) {
    openings.push(...pair(at(v), floor(f), { floor: f, low: 0.4 }))
    frame(k, W, at(v), 1.9, floor(f) + 0.35, floor(f) + 2.85)
    fan(k, W, at(v), 2.1, floor(f) + 2.88, { rise: f % 2 ? 0.24 : 0.08 })
    hung.flat.push(onWall(W, at(v), floor(f) + 0.05))
  }
  great(k, W, at(8.5), openings)
  for (const v of [15.6, 18.5, 21.4]) for (let f = 0; f < 6; f++) brown.push({ s: at(v), w: 1.15, y0: floor(f) + 0.95, y1: floor(f) + (f ? 2.8 : 3.3), nx: 2, ny: 4, floor: f })
  // the door of the restaurant, with its own small canopy
  openings.push({ s: at(11.9), w: 1.5, y0: 0.12, y1: 3.2, nx: 2, ny: 3, type: GLAZING.sashes, floor: 0, recess: 0.4, sill: false })
  k.front('brick', W, 0.1, CORNICE, openings, brick, 0, split, W.length)
  k.front('brick', W, 0.1, CORNICE - 1, brown, BROWN, -0.25, 0, split)
  k.quad('brick', W.at(split, 0.1, 0), W.at(split, 0.1, -0.25), W.at(split, CORNICE, -0.25), W.at(split, CORNICE, 0), brick)
  for (const each of brown) fan(k, wall(W.spot(0, -0.25), W.spot(W.length, -0.25)), each.s, 1.2, each.y1 + 0.03, { high: 0.3, rise: 0.04, colour: '#9c6a50' })
  plinth(k, W)
  const line = lineOf(W, split, W.length)
  band(k, line, floor(1) - 0.02, { out: 0.18, high: 0.42 })
  band(k, line, floor(4) - 0.05)
  band(k, line, CORNICE - 0.05, { out: 0.4, high: 0.7 })
  band(k, lineOf(W, 0, split, -0.25), CORNICE - 1.2, { out: 0.3, high: 0.5, colour: '#77503e' })
  for (const v of [-11.8, -4.6]) pipe(k, W, at(v), 0.2, CORNICE - 0.8)
  const s = at(11.9)
  k.block('gloss', W, s - 1.15, s + 1.15, 3.3, 3.55, 0, 1.15, COLOURS.green)
  k.quad('lit', W.at(s + 1.1, 3.29, 0), W.at(s - 1.1, 3.29, 0), W.at(s - 1.1, 3.29, 1.1), W.at(s + 1.1, 3.29, 1.1), '#ffdca4')
}

/** A black pipe down a wall, with its clips and its head. */
function pipe(k: Kit, W: Wall, s: number, y0: number, y1: number) {
  k.block('iron', W, s - 0.045, s + 0.045, y0, y1, 0.03, 0.12, iron, 'bt')
  k.block('iron', W, s - 0.17, s + 0.17, y1 - 0.35, y1, 0.02, 0.28, iron)
  if (k.fine) for (let y = y0 + 1.5; y < y1 - 1; y += 1.9) k.block('iron', W, s - 0.1, s + 0.1, y, y + 0.08, 0.02, 0.17, iron)
}

/** The eight corners of the tower, from the south-west round the north. */
function octagon(by = 0): Spot[] {
  const [u, v] = TOWER.middle
  const r = (TOWER.across / 2 + by) / Math.cos(Math.PI / 8)
  return Array.from({ length: 8 }, (_, i): Spot => {
    const a = (i * 45 + 22.5) * Math.PI / 180
    return [u - Math.sin(a) * r, v + Math.cos(a) * r]
  })
}

/** The corner tower: sheer brick towards the crossing, and a column of round bays towards either street. */
function tower(k: Kit, hung: Hung) {
  const ring = octagon()
  const { high } = TOWER
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % 8])
    const m = W.length / 2
    const streets = i === 1 || i === 3
    const openings: Opening[] = []
    if (streets) {
      great(k, W, m, openings, 1.9)
      bows(k, W, m, 2.75, 0.75, 1, 7, hung.bow)
    }
    const inner = i > 4 ? CORNICE - 2 : 0.1
    k.front('brick', W, inner, high, openings, brick)
    if (inner < 1) plinth(k, W)
    if (i === 2) {
      pipe(k, W, W.length - 0.3, 0.3, high - 0.9) // at the edge, where it does not cut the brick in two
      // long panels of rubbed brick or so much plain wall would look forgotten
      if (k.fine) for (const s of [m - 1.05, m + 1.05]) for (let f = 1; f < 6; f++) for (const side of [-1, 1]) k.block('rubbed', W, s + side * 0.55 - 0.05, s + side * 0.55 + 0.05, floor(f) + 0.5, floor(f) + 2.9, 0, 0.045, BAND)
    }
  })
  const low = [...octagon().slice(1, 5)]
  for (const [y, size] of [[floor(1) - 0.02, 0.42], [floor(4) - 0.05, 0.34]] as const) band(k, low, y, { high: size })
  band(k, ring, CORNICE - 0.05, { closed: true, out: 0.22, high: 0.44 })
  k.sweep('brick', ring, [[0, high - 0.95], [0.2, high - 0.8], [0.26, high - 0.6], [0.02, high - 0.5], [0.02, high - 0.14]], BAND, true)
  k.sweep('ashlar', ring, [[0.02, high - 0.14], [0.14, high - 0.1], [0.14, high + 0.06], [-0.4, high + 0.08], [-0.4, high - 0.9]], stone, true)
  k.cap('lead', offset(ring, -0.4), high - 0.9, COLOURS.lead)
  // where the tower meets the side front a tall stack rises, with an eight-sided head
  const [u, v] = [WEST + 1.05, TOWER.middle[1] + 5.3]
  k.box('brick', [u - 1.25, 0, v - 1.1], [u + 0.95, 26, v + 1.1], brick)
  for (const y of [floor(4), CORNICE, 25.4]) k.sweep('brick', [[u - 1.25, v + 1.1], [u - 1.25, v - 1.1], [u + 0.95, v - 1.1], [u + 0.95, v + 1.1]], [[0, y - 0.3], [0.14, y - 0.1], [0.14, y + 0.15], [0, y + 0.25]], BAND)
  k.lathe('brick', u - 0.15, v, [[1.1, 26], [0.95, 26.2], [0.95, 28], [1.15, 28.25], [1.15, 28.5], [0.5, 28.6]], brick, 8)
}

/** The iron verandah over the cornice: thin posts, an open rail and a dark roof between the bays. */
function verandah(k: Kit, u0: number, u1: number) {
  const [v0, v1, y, high] = [NORTH + 0.1, NORTH + 1.7, CORNICE + 0.2, 2.35]
  const W = wall([u0, v0], [u1, v0])
  const n = Math.round(W.length / 1.8)
  for (let i = 0; i <= n; i++) {
    const s = 0.04 + (W.length - 0.08) * i / n
    k.block('iron', W, s - 0.04, s + 0.04, y, y + high, -0.04, 0.04, iron, 'bt')
    if (!k.fine || i === n) continue
    const step = (W.length - 0.08) / n
    for (const [a, b] of [[0, 0.45], [step, step - 0.45]]) { // brackets like leaves under the roof
      const [p, q] = a < b ? [s + b, s + a] : [s + a, s + b]
      k.quad('iron', W.at(p, y + high - (a < b ? 0.1 : 0.5), 0), W.at(q, y + high - (a < b ? 0.5 : 0.1), 0), W.at(q, y + high, 0), W.at(p, y + high, 0), iron)
    }
  }
  k.quad('scrolls', W.at(W.length, y, 0), W.at(0, y, 0), W.at(0, y + 1, 0), W.at(W.length, y + 1, 0), iron, [[W.length, 0], [0, 0], [0, 1], [W.length, 1]])
  k.block('iron', W, -0.05, W.length + 0.05, y + high - 0.16, y + high, -0.06, 0.07, iron)
  const at = (s: number, h: number, out: number) => W.at(s, y + high + h, out)
  k.quad('seamed', at(W.length, 0, 0.22), at(0, 0, 0.22), at(0, 0.35, v0 - v1), at(W.length, 0.35, v0 - v1), '#3b3e42')
  k.quad('iron', at(0, -0.02, 0.22), at(W.length, -0.02, 0.22), at(W.length, 0.3, v0 - v1), at(0, 0.3, v0 - v1), '#4a4540')
  k.quad('iron', at(W.length, -0.08, 0.22), at(0, -0.08, 0.22), at(0, 0.02, 0.22), at(W.length, 0.02, 0.22), iron)
}

/** Cream awnings over six of the great windows, with a scalloped edge. Each hangs at a middle along the wall. */
function awnings(k: Kit, middles: readonly number[]) {
  const W = wall([WEST, NORTH], [WING, NORTH])
  const [half, out, top, low] = [1.5, 1.75, 4.05, 2.85]
  for (const u of middles) {
    const s = u - WEST
    const at = (along: number, y: number, o: number) => W.at(s + along, y, o)
    const N = k.fine ? 10 : 5
    for (let i = 0; i < N; i++) {
      const [a, b] = [-half + 2 * half * i / N, -half + 2 * half * (i + 1) / N]
      k.quad('awning', at(b, low, out), at(a, low, out), at(a, top, 0.08), at(b, top, 0.08), COLOURS.awning, [[b, 0], [a, 0], [a, 2], [b, 2]])
      const c = (a + b) / 2
      k.quad('awning', at(c, low - 0.27, out), at(a, low - 0.17, out), at(a, low, out), at(c, low, out), COLOURS.awning)
      k.quad('awning', at(b, low - 0.17, out), at(c, low - 0.27, out), at(c, low, out), at(b, low, out), COLOURS.awning)
    }
    k.quad('awning', at(half, low - 0.02, out + 0.012), at(-half, low - 0.02, out + 0.012), at(-half, low + 0.03, out + 0.012), at(half, low + 0.03, out + 0.012), COLOURS.green)
    k.tri('awning', at(-half, low, 0.08), at(-half, low, out), at(-half, top, 0.08), '#d8d0bd')
    k.tri('awning', at(half, low, out), at(half, low, 0.08), at(half, top, 0.08), '#d8d0bd')
    // a row of small lamps hangs under the cloth, close to the wall
    for (const d of k.fine ? [-1, -0.34, 0.34, 1] : [0]) k.block('lit', W, s + d - (k.fine ? 0.09 : 0.9), s + d + (k.fine ? 0.09 : 0.9), 3.56, 3.68, 0.26, 0.42, '#ffdca4')
    for (const side of [-half, half]) k.block('iron', W, s + side - 0.02, s + side + 0.02, low - 0.02, low + 0.02, 0, out, iron)
  }
}

/** The old house of 1898, up to its cornice. */
export function house(work: Work) {
  const { k, to } = work
  const hung: Hung = { bay: [], flat: [], bow: [], long: [] }
  k.trim = { finish: 'rubbed', colour: '#b9a894', reveal: '#84503e' }
  k.group = 'own house'
  mainFront(k, hung)
  sideFront(k, hung)
  tower(k, hung)
  k.group = 'own verandah'
  verandah(k, TOWER.middle[0] + 4.7, MIDDLE.from)
  verandah(k, MIDDLE.to, OUTER - 0.1)
  k.group = 'own awnings'
  awnings(k, [0, 1, 2].flatMap((i) => [FLANK[0] + 1.35 + (i + 1) * BAY, FLANK[1] + 1.35 + i * BAY]))
  const steps = k.fine ? 9 : 6
  // where the best machines draw it, the iron nearest to whoever arrives is made bar by bar
  const wrought = work.detail.corners
  const close = ({ at: [u, , v] }: Stand) => wrought && isClose(u, v)
  for (const [name, stands, wide, out, brackets] of [['bay', hung.bay, 3.1, 1.5, false], ['flat', hung.flat, 2.3, 0.62, k.fine], ['tower', hung.bow, 3.3, 1.3, false], ['outer', hung.long, 3.6, 1.4, false]] as const) {
    const hang = (true_: boolean) => (f: Faces) => balcony(f, bow(wide, out, steps), out, { bands: k.fine ? 4 : 1, brackets, wrought: true_ })
    setDown(to, `${name} balconies`, hang(false), stands.filter((each) => !close(each)))
    setDown(to, `${name} balconies close by`, hang(true), stands.filter(close))
  }
  // the round stone brackets under the lowest bays of the tower
  const ring = octagon()
  for (const i of [1, 3]) {
    const W = wall(ring[i], ring[i + 1])
    const [u, v] = W.spot(W.length / 2, 0)
    k.lathe('ashlar', u, v, [[0.08, 2.95], [0.3, 3.05], [0.42, 3.4], [0.62, 3.55], [0.9, 4.1], [1.25, 4.3], [1.36, 4.62], [1.3, 4.7]], stone, k.fine ? 16 : 8)
  }
}

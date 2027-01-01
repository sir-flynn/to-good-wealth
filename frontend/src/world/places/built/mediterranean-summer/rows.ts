import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import { chance, type Random } from '../../kit/random'
import type { Work } from '../kind'
import { CORNER_NW, CORNER_S, CORNER_SW, CREAM, GREEN, type House, NORTH_HOUSES, onRow, QUAY, ROW, shares, SOUTH_END, SOUTH_HOUSES, SQUARE_HOUSES } from './measures'

// The painted houses: one wall of tall thin fronts round the harbour. Nothing on them is of stone. Corner blocks, floor lines, gables and
// one window in six are only painted.

const [SHOP, FLOOR] = [4, 3.05]
const [PANE, TALL] = [1, 1.8]
const SLATE = ['#77777a', '#6b6d72', '#807b78']
const TILE = ['#a9805f', '#b28a68']
/** The plan of a house: its front from a to b, with the water on the left, and its back from c to d. */
type Plan = readonly [a: Spot, b: Spot, c: Spot, d: Spot]
const mix = (p: Spot, q: Spot, t: number): Spot => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]

/** Where a spot of a wall lies for the plaster: along it, and how high the whole wall is, packed into one number. */
const packed = (s: number, top: number) => s + 40 * Math.round(top * 4)

/** Part of a plastered wall. */
function plaster(k: Kit, W: Wall, s0: number, s1: number, y0: number, y1: number, top: number, colour: string) {
  const [a, b] = [packed(s0, top), packed(s1, top)]
  k.quad('plaster', W.at(s1, y0), W.at(s0, y0), W.at(s0, y1), W.at(s1, y1), colour, [[b, y0], [a, y0], [a, y1], [b, y1]])
}

interface Hole { s: number; w: number; y0: number; y1: number }
/** A plastered wall with holes in it, all those of one floor being as high. */
function pierced(k: Kit, W: Wall, y0: number, y1: number, top: number, floors: readonly (readonly Hole[])[], colour: string) {
  let y = y0
  for (const holes of floors) {
    if (!holes.length) continue
    const [low, high] = [holes[0].y0, holes[0].y1]
    if (low > y) plaster(k, W, 0, W.length, y, low, top, colour)
    let s = 0
    for (const hole of holes) {
      plaster(k, W, s, hole.s - hole.w / 2, low, high, top, colour)
      s = hole.s + hole.w / 2
    }
    plaster(k, W, s, W.length, low, high, top, colour)
    y = high
  }
  plaster(k, W, 0, W.length, y, y1, top, colour)
}

/** One leaf of a shutter, hung at a spot of the wall and turned so many degrees out from it. */
function leaf(k: Kit, W: Wall, hinge: number, way: 1 | -1, y0: number, y1: number, turn: number, wide = PANE / 2, out = 0.06) {
  const a = turn * Math.PI / 180
  const [s, d] = [hinge + way * Math.cos(a) * wide, out + Math.sin(a) * wide]
  const [p, q] = way > 0 ? [[s, d], [hinge, out]] : [[hinge, out], [s, d]]
  k.quad('shutter', W.at(p[0], y0, p[1]), W.at(q[0], y0, q[1]), W.at(q[0], y1, q[1]), W.at(p[0], y1, p[1]), GREEN, [[wide, 0], [0, 0], [0, y1 - y0], [wide, y1 - y0]])
}

type Kind = 'open' | 'closed' | 'ajar' | 'propped' | 'painted'
const kindOf = (random: Random): Kind => {
  const n = random()
  return n < 0.17 ? 'painted' : n < 0.45 ? 'closed' : n < 0.62 ? 'propped' : n < 0.78 ? 'ajar' : 'open'
}

/** A window with its painted frame and its green shutters. Whether it needs a hole in the wall is the wall's business. */
function window_(k: Kit, W: Wall, s: number, y: number, kind: Kind, fine: boolean, frame: string, high = TALL) {
  const [a, b, top] = [s - PANE / 2, s + PANE / 2, y + high]
  const hollow = kind === 'open' || kind === 'ajar'
  if (!fine) {
    k.face('plain', W, a - 0.17, b + 0.17, y - 0.17, top + 0.17, 0.02, frame)
    if (hollow) {
      k.pane(W, a, b, y, top, 0.04, { nx: 2, ny: 3 })
      leaf(k, W, a, -1, y, top, 0)
      leaf(k, W, b, 1, y, top, 0)
    } else leaf(k, W, a, 1, y, top, 0, PANE)
    return
  }
  for (const [s0, s1, y0, y1] of [[a - 0.17, b + 0.17, top, top + 0.2], [a - 0.17, a, y, top], [b, b + 0.17, y, top]]) k.face('plain', W, s0, s1, y0, y1, 0.025, frame)
  k.block('plain', W, a - 0.24, b + 0.24, y - 0.13, y, 0, 0.14, frame)
  if (hollow) {
    k.opening(W, { s, w: PANE, y0: y, y1: top, recess: 0.24, sill: false, nx: 2, ny: 3 })
    const turn = kind === 'open' ? 4 : 58
    leaf(k, W, a, -1, y, top, turn)
    leaf(k, W, b, 1, y, top, turn)
  } else if (kind === 'propped') { // the lower flap is pushed out at its foot, for air
    const split = y + high * 0.56
    leaf(k, W, a, 1, split, top, 0)
    leaf(k, W, b, -1, split, top, 0)
    for (const side of [0, 1]) {
      const [s0, s1] = [a + side * PANE / 2, a + (side + 1) * PANE / 2]
      k.quad('shutter', W.at(s1, y + 0.1, 0.46), W.at(s0, y + 0.1, 0.46), W.at(s0, split, 0.07), W.at(s1, split, 0.07), GREEN, [[PANE / 2, 0], [0, 0], [0, split - y], [PANE / 2, split - y]])
    }
    k.face('plain', W, a, b, y, split, 0.01, '#1b2220')
  } else if (kind === 'closed') {
    leaf(k, W, a, 1, y, top, 0)
    leaf(k, W, b, -1, y, top, 0)
  } else k.face('shutter', W, a, b, y, top, 0.03, '#45685a') // painted on the wall, and a little faded
}

/** A blind of canvas over a shop, with a scalloped edge. */
export function blind(k: Kit, W: Wall, s0: number, s1: number, y: number, out: number, colour: string, fine: boolean) {
  const [drop, foot] = [0.82, y - 0.82]
  k.quad('blind', W.at(s1, foot, out), W.at(s0, foot, out), W.at(s0, y, 0.06), W.at(s1, y, 0.06), colour, [[s1, 0], [s0, 0], [s0, out], [s1, out]])
  const n = fine ? Math.max(3, Math.round((s1 - s0) / 0.34)) : 1
  for (let i = 0; i < n; i++) {
    const [a, b] = [s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n]
    k.quad('blind', W.at(b, foot - 0.2, out), W.at(a, foot - 0.2, out), W.at(a, foot, out), W.at(b, foot, out), colour, [[b, 0], [a, 0], [a, 0.2], [b, 0.2]])
    if (fine) k.quad('blind', W.at(a + (b - a) * 0.72, foot - 0.32, out), W.at(a + (b - a) * 0.28, foot - 0.32, out), W.at(a, foot - 0.2, out), W.at(b, foot - 0.2, out), colour)
  }
  if (!fine) return
  for (const s of [s0, s1]) { // its sides
    const [a, b, c] = [W.at(s, y, 0.06), W.at(s, foot, out), W.at(s, foot - 0.2, out)]
    k.tri('blind', a, b, c, colour)
  }
  for (const s of [s0 + 0.1, s1 - 0.1]) k.block('iron', W, s - 0.02, s + 0.02, y - drop - 0.05, y - drop - 0.01, 0, out, '#3a3d3c')
}

/** An iron balcony on a thin slab. */
function balcony(k: Kit, W: Wall, s0: number, s1: number, y: number) {
  const out = 0.85
  k.block('plain', W, s0, s1, y - 0.14, y, 0, out, CREAM)
  const rail = (a: Point, b: Point, long: number) => k.quad('railing', a, b, [b[0], b[1] + 1, b[2]], [a[0], a[1] + 1, a[2]], '#26302c', [[0, 0], [long, 0], [long, 1], [0, 1]])
  rail(W.at(s1 - 0.05, y, out - 0.05), W.at(s0 + 0.05, y, out - 0.05), s1 - s0)
  rail(W.at(s1 - 0.05, y, 0), W.at(s1 - 0.05, y, out - 0.05), out)
  rail(W.at(s0 + 0.05, y, out - 0.05), W.at(s0 + 0.05, y, 0), out)
}

/** A line of washing under two windows. */
function washing(k: Kit, W: Wall, s0: number, s1: number, y: number, random: Random) {
  k.block('plain', W, s0, s1, y + 0.02, y + 0.035, 0.4, 0.415, '#b8b4a8')
  const things = ['#ece8df', '#dfe4e6', '#7f9fb8', '#ece8df', '#c8605a', '#e7d9b0', '#ece8df']
  for (let s = s0 + 0.15, i = 0; s < s1 - 0.4; i++) {
    const [w, h] = [0.35 + random() * 0.5, 0.5 + random() * 0.7]
    k.face('blind', W, s, Math.min(s1, s + w), y - h, y + 0.02, 0.41, things[i % things.length])
    s += w + 0.08
  }
}

const shade = (hex: string, by: number) => `#${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by)).toString(16).padStart(2, '0')).join('')}`

/** A gable painted over a window. */
function gable(k: Kit, W: Wall, s: number, y: number, bow: boolean, colour: string) {
  const [half, rise] = [0.84, 0.46]
  k.face('plain', W, s - half, s + half, y, y + 0.1, 0.03, colour)
  const line = Array.from({ length: bow ? 7 : 3 }, (_, i) => {
    const t = i / (bow ? 6 : 2) * 2 - 1
    return [s + t * half, y + 0.1 + rise * (bow ? Math.sqrt(1 - t * t * 0.96) : 1 - Math.abs(t))] as const
  })
  for (let i = 1; i + 1 < line.length; i++) k.tri('plain', W.at(line[0][0], line[0][1], 0.03), W.at(line[i][0], line[i][1], 0.03), W.at(line[i + 1][0], line[i + 1][1], 0.03), colour)
}

/** Where something grows on a roof: over the water, and how far from the front. */
export interface Garden { at: Spot; y: number }
interface Sides { gardens?: Garden[]; /** How high the neighbours are on the side of a and on that of b. */ before?: number; after?: number; /** The foot of the house. */ foot?: number; blinds?: boolean; random: Random; fine: boolean; detailed?: boolean }

/** A tall painted house. */
export function house(k: Kit, [a, b, c, d]: Plan, spec: House, { before = 0, after = 0, foot = QUAY, blinds = true, random, fine, gardens }: Sides) {
  const { high, wall: colour, bays, bands, blocks, gables, terrace, tiles, flank } = spec
  const [W, top] = [wall(a, b), foot + high]
  const frame = bands && bands !== '#8d5f3e' ? bands : CREAM
  const floors = Math.max(2, Math.round((high - SHOP - 0.5) / FLOOR))
  const storey = (high - SHOP - 0.55) / floors
  const level = (i: number) => foot + SHOP + storey * i
  const across = Array.from({ length: bays }, (_, i) => W.length * (i + 0.5 + (bays > 2 ? 0.06 * (1 - i) : 0.05 * (1 - 2 * i))) / bays)
  const windows = Array.from({ length: floors }, (_, i) => across.map((s) => ({ s, y: level(i) + 0.72, kind: kindOf(random), high: i === floors - 1 && storey < 2.9 ? 1.45 : TALL })))
  // the ground floor: shops and cafes, dark inside, with warm lamps
  const shops = W.length > 6.9 ? 2 : W.length > 6.1 && random() < 0.5 ? 2 : 1
  const doors = Array.from({ length: shops }, (_, i): Hole => ({ s: W.length * (shops > 1 ? 0.27 + 0.46 * i : 0.42), w: Math.min(2.4, W.length / shops - 0.9), y0: foot, y1: foot + 2.95 }))
  const arched = !bands || random() < 0.3
  if (fine) {
    pierced(k, W, foot - 0.4, top, top, [doors, ...windows.map((row) => row.filter(({ kind }) => kind === 'open' || kind === 'ajar').map(({ s, y, high: h }) => ({ s, w: PANE, y0: y, y1: y + h })))], colour)
  } else plaster(k, W, 0, W.length, foot - 0.4, top, top, colour)
  for (const { s, w, y0, y1 } of doors) {
    const [s0, s1, back] = [s - w / 2, s + w / 2, fine ? -0.6 : 0.03]
    k.face('shop', W, s0, s1, y0, y1, back, '#ffffff')
    if (!fine) continue
    k.quad('plain', W.at(s0, y0, back), W.at(s0, y0, 0), W.at(s0, y1, 0), W.at(s0, y1, back), '#a79a86')
    k.quad('plain', W.at(s1, y0, 0), W.at(s1, y0, back), W.at(s1, y1, back), W.at(s1, y1, 0), '#a79a86')
    k.quad('plain', W.at(s1, y1, back), W.at(s0, y1, back), W.at(s0, y1, 0), W.at(s1, y1, 0), '#8f8474')
    if (arched) { // a low arch: its corners are filled
      const at = (i: number) => [s - w / 2 * Math.cos(i / 8 * Math.PI), y1 - 0.75 + 0.75 * Math.sin(i / 8 * Math.PI)] as const
      for (let i = 0; i < 8; i++) {
        const [[p, q], [p1, q1]] = [at(i), at(i + 1)]
        const edge = i < 4 ? s0 : s1
        k.tri('plain', W.at(p1, q1, 0.01), W.at(p, q, 0.01), W.at(edge, y1, 0.01), colour)
      }
      k.tri('plain', W.at(s1, y1, 0.01), W.at(s, y1, 0.01), W.at(s, y1 - 0.001, 0.01), colour)
    }
    for (const side of [s0 - 0.09, s1 + 0.09]) k.face('plain', W, side - 0.09, side + 0.09, y0, y1 + 0.18, 0.02, frame)
    k.face('plain', W, s0, s1, y1, y1 + 0.18, 0.02, frame)
  }
  k.face('plain', W, 0, W.length, foot - 0.4, foot + 0.55, 0.018, shade(colour, 0.66)) // a darker foot, against the splashes
  // what is painted on it
  if (bands) for (let i = 0; i <= floors - 1; i++) k.face('plain', W, 0, W.length, level(i) - 0.16, level(i) + 0.14, 0.015, bands)
  else k.face('plain', W, 0, W.length, level(0) - 0.14, level(0) + 0.1, 0.015, CREAM)
  if (blocks) {
    const tall = fine ? 0.62 : 1.24
    for (let y = level(0) + 0.1, i = 0; y < top - 0.6; y += tall, i++) for (const end of [0, 1]) {
      const w = i % 2 ? 0.44 : 0.72
      if (fine || end === i % 2) k.face('plain', W, end ? W.length - w : 0, end ? W.length : w, y + 0.03, y + tall - 0.03, 0.017, CREAM)
    }
  }
  windows.forEach((row, i) => row.forEach(({ s, y, kind, high: h }) => {
    window_(k, W, s, y, kind, fine, frame, h)
    if (gables === i + 1 && fine) gable(k, W, s, y + h + 0.24, high % 2 > 0, frame)
  }))
  if (spec.balcony && fine) balcony(k, W, Math.max(0.5, across[0] - 1), Math.min(W.length - 0.5, across[bays - 1] + 1), level(spec.balcony - 1) + 0.5)
  if (spec.washing && fine) washing(k, W, across[0] - 0.7, across[bays - 1] + 0.7, level(spec.washing - 1) + 0.55, random)
  if (spec.blind && blinds) blind(k, W, 0.35, W.length - 0.35, foot + 3.5, 2.2, spec.blind, fine)
  // its sides, where they stand over the neighbours, and its back
  for (const [p, q, next] of [[d, a, before], [b, c, after]] as [Spot, Spot, number][]) {
    if (next > high + 1.2) continue
    const S = wall(p, q)
    const low = next ? foot + next - 1.5 : foot - 0.5
    plaster(k, S, 0, S.length, low, top, top, flank ?? shade(colour, 0.92))
    for (let y = top - 2.9; y > low + 1.9; y -= storey) for (const s of [S.length * 0.3, S.length * 0.68]) if (random() < 0.62) window_(k, S, s, y, fine ? kindOf(random) === 'propped' ? 'propped' : 'closed' : 'closed', fine, CREAM, 1.5)
  }
  const B = wall(c, d)
  plaster(k, B, 0, B.length, foot - 0.5, top, top, shade(colour, 0.9))
  roof(k, [a, b, c, d], top, { terrace, tiles, colour, random, fine })
  if (terrace) for (const s of [0.1, 0.34, 0.66, 0.9]) gardens?.push({ at: W.spot(W.length * s, -0.6), y: top })
}

function roof(k: Kit, [a, b, c, d]: Plan, y: number, { terrace, tiles, colour, random, fine }: { terrace?: boolean; tiles?: boolean; colour: string; random: Random; fine: boolean }) {
  const W = wall(a, b)
  // the cornice: two steps, and its shade on the wall
  k.block('plain', W, 0, W.length, y - 0.42, y - 0.2, 0, 0.16, CREAM)
  k.block('plain', W, 0, W.length, y - 0.2, y, 0, 0.34, CREAM)
  if (terrace) {
    k.cap('plain', [a, b, c, d], y + 0.02, '#b08a72')
    const line = [d, a, b, c]
    for (let i = 0; i < 3; i++) {
      const R = wall(line[i], line[i + 1])
      k.quad('railing', R.at(R.length, y, -0.08), R.at(0, y, -0.08), R.at(0, y + 1, -0.08), R.at(R.length, y + 1, -0.08), '#2c3833', [[R.length, 0], [0, 0], [0, 1], [R.length, 1]])
    }
    // a pergola with a reed mat, and the room under the stairs
    const [s0, s1] = [W.length * 0.18, W.length * 0.72]
    if (fine) for (const s of [s0, s1]) for (const out of [-1, -3.6]) k.block('plain', W, s - 0.05, s + 0.05, y, y + 2.3, out - 0.05, out + 0.05, '#d9d2c0')
    k.block('blind', W, s0 - 0.25, s1 + 0.25, y + 2.3, y + 2.36, -3.9, -0.7, '#d8c79f')
    const deep = Math.hypot(d[0] - a[0], d[1] - a[1])
    const [r0, r1] = [W.length * 0.3, W.length * 0.72]
    k.block('plaster', W, r0, r1, y, y + 2.3, -deep + 0.5, -deep + 2.9, shade(colour, 0.98), 't')
    k.block('slate', W, r0 - 0.2, r1 + 0.2, y + 2.3, y + 2.42, -deep + 0.3, -deep + 3.1, '#8a8378')
    k.face('shutter', W, r0 + 0.4, r0 + 1.2, y, y + 1.95, -deep + 2.93, GREEN)
    return
  }
  const rise = 1.5
  const [out, over] = [0.55, 0.06]
  const along = (p: Spot, q: Spot, far: number): Spot => mix(p, q, far / Math.hypot(q[0] - p[0], q[1] - p[1]))
  const ridge = [mix(a, d, 0.5), mix(b, c, 0.5)]
  const [e, f] = [along(a, d, -out), along(b, c, -out)]
  const [g, h] = [along(c, b, -out), along(d, a, -out)]
  const up = ([u, v]: Spot, at: number): Point => [u, at, v]
  const cover = (tiles ? TILE : SLATE)[Math.floor(random() * (tiles ? 2 : 3))]
  const finish = tiles ? 'pantile' : 'slate'
  const wide = W.length
  const run = Math.hypot(rise, 5.5)
  k.quad(finish, up(f, y - 0.02), up(e, y - 0.02), up(ridge[0], y + rise), up(ridge[1], y + rise), cover, [[wide, 0], [0, 0], [0, run], [wide, run]])
  k.quad(finish, up(h, y - 0.02), up(g, y - 0.02), up(ridge[1], y + rise), up(ridge[0], y + rise), cover, [[wide, 0], [0, 0], [0, run], [wide, run]])
  k.quad('plain', up(a, y), up(b, y), up(f, y - 0.04), up(e, y - 0.04), '#8f8676')
  k.quad('plain', up(f, y - 0.12), up(e, y - 0.12), up(e, y + over), up(f, y + over), '#6f6a62') // the gutter
  k.tri('plaster', up(d, y), up(a, y), up(ridge[0], y + rise), shade(colour, 0.92))
  k.tri('plaster', up(b, y), up(c, y), up(ridge[1], y + rise), shade(colour, 0.92))
  const s = wide * (0.25 + random() * 0.5)
  const back = -3 - random() * 2
  k.block('plaster', W, s - 0.35, s + 0.35, y + 0.4, y + 2.3, back - 0.35, back + 0.35, shade(colour, 1.02))
  k.block('slate', W, s - 0.48, s + 0.48, y + 2.3, y + 2.42, back - 0.48, back + 0.48, '#6b6d72')
}

/** Houses side by side between two spots, as deep as they are told. */
function straight(k: Kit, from: Spot, to: Spot, houses: readonly House[], deep: number, random: Random, fine: boolean, gardens: Garden[], foot = QUAY, ends: readonly [number, number] = [0, 0]) {
  const { facing: [x, z] } = wall(from, to)
  const back = ([u, v]: Spot): Spot => [u - x * deep, v - z * deep]
  shares(houses).forEach(([s0, s1], i) => {
    const [a, b] = [mix(from, to, s0), mix(from, to, s1)]
    house(k, [a, b, back(b), back(a)], houses[i], { before: houses[i - 1]?.high ?? ends[0], after: houses[i + 1]?.high ?? ends[1], random, fine, foot, gardens })
  })
}

/** All the painted houses. */
export function rows({ k, detail, plant, flowers }: Work) {
  const gardens: Garden[] = []
  const fine = detail.mouldings
  const random = chance(1830)
  k.trim = { finish: 'plain', colour: CREAM, reveal: '#b9ad97' }
  k.group = 'own north row'
  const bearing = (t: number) => ROW.from + (ROW.to - ROW.from) * t
  shares(NORTH_HOUSES).forEach(([s0, s1], i) => {
    const [f0, f1] = [bearing(s0), bearing(s1)]
    const deep = -(10 + (i * 7) % 4)
    house(k, [onRow(f0), onRow(f1), onRow(f1, deep), onRow(f0, deep)], NORTH_HOUSES[i], { before: NORTH_HOUSES[i - 1]?.high, after: NORTH_HOUSES[i + 1]?.high ?? 16, random, fine, gardens })
  })
  k.group = 'own square houses'
  const [north, west, south] = SQUARE_HOUSES
  straight(k, onRow(ROW.to), CORNER_NW, north, 10, random, fine, gardens, QUAY + 0.4, [17, 15])
  straight(k, CORNER_NW, CORNER_SW, west, 10, random, fine, gardens, QUAY + 1.4, [13, 13])
  straight(k, CORNER_SW, CORNER_S, south, 10, random, fine, gardens, QUAY + 0.5, [15, 14])
  k.group = 'own south row'
  straight(k, CORNER_S, SOUTH_END, SOUTH_HOUSES, 9, random, fine, gardens, QUAY, [14, 0])
  plant('bush', gardens.map(({ at, y }, i) => ({ at, y, high: 1.1 + (i % 3) * 0.35, tint: new Color(0.75, 0.9, 0.7) })), fine ? 1 : 0)
  flowers(gardens.filter((_, i) => i % 2 === 0).map(({ at: [u, v], y }, i) => ({ at: [u + 0.5, v + 0.15], y: y + 0.3, size: 0.9, colour: ['#d65a86', '#c8385a', '#e6ddd0'][i % 3] })), 'flower', true)
}

import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Pen } from '../../kit/land/plan'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { alongLine } from '../../kit/land/rows'
import { clamp } from '../../kit/noise'
import { shapeOf, values } from '../../kit/shape'
import { Clay, KIND } from './clay'
import { person, Soft } from './figures'
import { type Guest, guest } from './guest'
import { ARCH, behind, CREAM, CU, CV, DECK, DECK_R, PLUM, STREET, WALL, WALL_R } from './measures'
import { bar, facing, type Stage } from './stage'

// What is seen from the walk that leads to it: the round wall under its dark roof, the deck, the steps, and the walk itself with its trees.

const [METAL, METAL_DARK, GLASS, PAVING, WHITE, GREY] = ['#c9cccd', '#9fa4a8', '#dfe6ea', '#a5a29b', '#dcdad3', '#83868a']
/** The steps down to the walk: half as wide as this, from the edge of the deck to the street. */
const STEPS = { half: 22.5, top: CV - 36 - DECK_R, run: 15 }
/** The walk: its middle, half its width and how far it goes. */
export const WALK = { u: 0, half: 13, from: STEPS.top - STEPS.run, to: -800 }

type Edge = readonly [out: number, y: number]
/** A strip of the round wall, seen from outside. */
function strip(k: Kit, finish: string, [r0, y0]: Edge, [r1, y1]: Edge, colour: string, within: (at: Point, out: Spot) => boolean = () => true) {
  let run = 0
  for (let i = 0; i < WALL.length; i++) {
    const [a, b, c, d] = [behind(i, 0, y0, 0, WALL, r0), behind(i + 1, 0, y0, 0, WALL, r0), behind(i + 1, 0, y1, 0, WALL, r1), behind(i, 0, y1, 0, WALL, r1)]
    const long = Math.hypot(a[0] - b[0], a[2] - b[2])
    const high = Math.hypot(r1 - r0, y1 - y0)
    const middle: Point = [(a[0] + b[0]) / 2, y0, (a[2] + b[2]) / 2]
    const [n, m] = [WALL[i].out, WALL[(i + 1) % WALL.length].out]
    const round = [n, m, m, n].map(([u, v]): Point => (y1 === y0 ? [0, y1 > 0 ? 1 : -1, 0] : [u, 0, v]))
    if (within(middle, n)) k.quad(finish, a, b, c, d, colour, [[run, 0], [run + long, 0], [run + long, high], [run, high]], y1 === y0 ? undefined : round)
    run += long
  }
}

/** The north middle is glass from the deck to the roof; the rest has bands of pale metal. */
const inGlass = ([u, , v]: Point) => v < CV && Math.abs(u - CU) < 52
const inMetal = (at: Point) => !inGlass(at)

function wall(stage: Stage) {
  const { k, done } = stage.kit('wall', { casts: true })
  const R = WALL_R
  strip(k, 'hall', [R, DECK], [R, DECK + 6.4], GLASS, inMetal)
  strip(k, 'hall', [R, DECK], [R, 49.4], '#ffffff', inGlass)
  // the metal stands out over the glass, in four great bands with lit glass between them
  const bands: [number, number][] = [[16.4, 22.6], [24.2, 30.6], [32.2, 38.8], [40.4, 47.2]]
  bands.forEach(([low, high], i) => {
    strip(k, 'skin', [R, low], [R + 1.3, low], METAL_DARK, inMetal)
    strip(k, 'seamed', [R + 1.3, low], [R + 1.3, high], METAL, inMetal)
    strip(k, 'skin', [R + 1.3, high], [R, high], METAL_DARK, inMetal)
    strip(k, 'hall', [R, high], [R, bands[i + 1]?.[0] ?? 49.4], '#cfd6da', inMetal)
  })
  // the upright edges of the metal on either side of the great window, and its fins
  for (let i = 0; i < WALL.length; i++) {
    const at = behind(i, 0, 0, 0, WALL, R)
    const next = behind(i + 1, 0, 0, 0, WALL, R)
    const out = WALL[i].out
    const middle: Point = [(at[0] + next[0]) / 2, 0, (at[2] + next[2]) / 2]
    const before = behind(i + WALL.length - 1, 0, 0, 0, WALL, R)
    const last: Point = [(at[0] + before[0]) / 2, 0, (at[2] + before[2]) / 2]
    const edge = inGlass(middle) !== inGlass(last)
    if (!inGlass(middle) && !edge) continue
    const [wide, deep] = edge ? [0.9, 2] : [0.22, 1.1]
    const [x, z] = [out[1] * wide, -out[0] * wide]
    const spot = (s: number, o: number, y: number): Point => [at[0] + x * s + out[0] * o, y, at[2] + z * s + out[1] * o]
    k.quad('skin', spot(-1, deep, DECK), spot(1, deep, DECK), spot(1, deep, 49.4), spot(-1, deep, 49.4), WHITE)
    k.quad('skin', spot(1, deep, DECK), spot(1, 0, DECK), spot(1, 0, 49.4), spot(1, deep, 49.4), METAL)
    k.quad('skin', spot(-1, 0, DECK), spot(-1, deep, DECK), spot(-1, deep, 49.4), spot(-1, 0, 49.4), METAL)
  }
  // the dark edge of the roof, thin as a disc, and over the doors a canopy
  strip(k, 'skin', [R - 4, 49.2], [R + 4.2, 49.5], '#2f3338')
  strip(k, 'skin', [R + 4.2, 49.5], [R + 4.6, 50.9], '#4a4e54')
  strip(k, 'skin', [R + 4.6, 50.9], [R - 4, 51.9], GREY)
  strip(k, 'skin', [R, 15.4], [R + 5, 15.7], '#6f7377', (at) => inGlass(at))
  strip(k, 'lit', [R + 5, 15.7], [R + 5, 16], '#e9dcc0', (at) => inGlass(at))
  strip(k, 'skin', [R + 5, 16], [R, 16.3], METAL_DARK, (at) => inGlass(at))
  done()
}

/** The paved deck with its white parapet, and the wall it stands on. */
function deck(stage: Stage) {
  const { k, done } = stage.kit('deck')
  strip(k, 'paving', [DECK_R, DECK], [WALL_R - 0.2, DECK], PAVING)
  strip(k, 'paving', [DECK_R + 40, STREET + 0.1], [DECK_R, STREET + 0.1], '#8f8c86')
  const [low, top] = [STREET - 3, DECK + 1.1]
  for (let i = 0; i < WALL.length; i++) {
    const [a, b] = [behind(i, 0, 0, 0, WALL, DECK_R), behind(i + 1, 0, 0, 0, WALL, DECK_R)]
    const [n, m] = [WALL[i].out, WALL[(i + 1) % WALL.length].out]
    const gap = a[2] < CV - 100 && Math.abs(n[0]) < 0.01 && Math.abs(m[0]) < 0.01
    const pieces: [number, number][] = gap ? clipped(a[0], b[0]) : [[0, 1]]
    const long = Math.hypot(a[0] - b[0], a[2] - b[2])
    for (const [s, t] of pieces) {
      const [p, q] = [s, t].map((w): Spot => [a[0] + (b[0] - a[0]) * w, a[2] + (b[2] - a[2]) * w])
      const at = ([u, v]: Spot, [x, z]: Spot, back: number, y: number): Point => [u - x * back, y, v - z * back]
      const round: Point[] = [n, m, m, n].map(([x, z]) => [x, 0, z])
      k.quad('concrete', at(p, n, 0, low), at(q, m, 0, low), at(q, m, 0, DECK), at(p, n, 0, DECK), '#a29f98', [[s * long, low], [t * long, low], [t * long, DECK], [s * long, DECK]], round)
      k.quad('painted', at(p, n, 0, DECK), at(q, m, 0, DECK), at(q, m, 0, top), at(p, n, 0, top), WHITE, undefined, round)
      k.quad('painted', at(q, m, 0.3, DECK), at(p, n, 0.3, DECK), at(p, n, 0.3, top), at(q, m, 0.3, top), WHITE)
      k.quad('painted', at(p, n, 0, top), at(q, m, 0, top), at(q, m, 0.3, top), at(p, n, 0.3, top), WHITE)
    }
  }
  // the steps: thirty of them, in two flights, with rails
  const N = stage.detail.mouldings ? 30 : 15
  const [u0, u1] = [WALK.u - STEPS.half, WALK.u + STEPS.half]
  const level = (i: number) => DECK - (DECK - STREET) * i / N
  const line = (i: number) => STEPS.top - (i <= N / 2 ? i / (N / 2) * 6.5 : 8.5 + (i / (N / 2) - 1) * 6.5)
  for (let i = 0; i < N; i++) {
    const [y0, y1, v0] = [level(i + 1), level(i), line(i)]
    const next = i + 1 === N / 2 ? STEPS.top - 8.5 : line(i + 1)
    k.quad('concrete', [u1, y0, v0], [u0, y0, v0], [u0, y1, v0], [u1, y1, v0], '#8d8a84')
    k.quad('paving', [u0, y0, v0], [u1, y0, v0], [u1, y0, next], [u0, y0, next], '#bdb9b0')
  }
  for (const side of [-1, 1]) {
    const u = WALK.u + side * STEPS.half
    const out = (pts: Point[]) => (side > 0 ? k.quad('concrete', pts[0], pts[1], pts[2], pts[3], '#a29f98') : k.quad('concrete', pts[1], pts[0], pts[3], pts[2], '#a29f98'))
    const end = STEPS.top - STEPS.run
    for (const inner of [0, 0.5]) { const x = u + side * inner; const pts: Point[] = [[x, STREET - 2, STEPS.top], [x, STREET - 2, end], [x, STREET + 1, end], [x, DECK + 1.1, STEPS.top]]; if (inner) out(pts); else out([pts[1], pts[0], pts[3], pts[2]]) }
    const [x0, x1] = [Math.min(u, u + side * 0.5), Math.max(u, u + side * 0.5)]
    k.quad('painted', [x1, DECK + 1.1, STEPS.top], [x1, STREET + 1, end], [x0, STREET + 1, end], [x0, DECK + 1.1, STEPS.top], WHITE)
    k.quad('painted', [x1, STREET - 2, end], [x0, STREET - 2, end], [x0, STREET + 1, end], [x1, STREET + 1, end], WHITE)
  }
  for (const u of [-11, 0, 11]) for (const [a, b] of [[0, N / 2], [N / 2, N]]) {
    const [p, q]: Point[] = [[u, level(a) + 0.95, line(a) - (a ? 2 : 0)], [u, level(b) + 0.95, line(b)]]
    bar(k, 'skin', p, q, 0.04, '#c5c8ca', 5)
    for (const t of [0, 0.5, 1]) { const at: Point = [u, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; bar(k, 'skin', [at[0], at[1] - 1, at[2]], at, 0.035, '#c5c8ca', 4) }
  }
  // the blocks the arch stands on
  for (const u of [ARCH.west, ARCH.east]) k.lathe('concrete', u, ARCH.foot, [[6, DECK - 1], [5.4, DECK + 1.2], [2.4, DECK + 2.4], [0, DECK + 2.4]], '#b1aea7', 18)
  done()

  function clipped(from: number, to: number): [number, number][] {
    const t = (u: number) => (u - from) / (to - from)
    const [s, e] = [t(WALK.u + STEPS.half), t(WALK.u - STEPS.half)].sort((p, q) => p - q)
    const all: [number, number][] = [[0, Math.min(1, s)], [Math.max(0, e), 1]]
    return all.filter(([p, q]) => q - p > 1e-4)
  }
}

/** The long straight walk from the station, paved in pale bands, with two rows of trees and tall lamps. */
function walk(stage: Stage) {
  const { k, done } = stage.kit('walk')
  const { at, floor, lamps, plant, whole, detail } = stage
  const y = (u: number, v: number) => at(u, v) - floor
  const random = chance(1923)
  const step = 12
  const { half, from, to } = WALK
  for (let v = from + 0.5; v > to; v -= step) {
    const n = Math.round((from - v) / step)
    const [v0, v1] = [v, v - step]
    const quad = (a: number, b: number, colour: string, up: number) => k.quad('wet', [a, y(a, v0) + up, v0], [b, y(b, v0) + up, v0], [b, y(b, v1) + up, v1], [a, y(a, v1) + up, v1], colour, [[a, v0 - from], [b, v0 - from], [b, v1 - from], [a, v1 - from]])
    quad(-half - 9, half + 9, '#7f7d79', 0.14)
    quad(-half + 4.5, half - 4.5, n % 2 ? '#98948b' : '#a5a096', 0.18)
  }
  // and the square before the steps, which is as wet
  for (const [a, b, near] of [[-62, -half + 4.5, 14], [half - 4.5, 62, 14], [-half + 4.5, half - 4.5, 14]]) {
    const far = b - a < 20 ? 0 : -46
    k.quad('wet', [a, STREET + 0.16, from + near], [b, STREET + 0.16, from + near], [b, far ? y(b, from + far) + 0.15 : STREET + 0.16, from + far], [a, far ? y(a, from + far) + 0.15 : STREET + 0.16, from + far], '#8f8c86', [[a, near], [b, near], [b, far], [a, far]])
  }
  const trees: { at: Spot; high: number; wide: number; tint: Color }[] = []
  for (let v = from - 16; v > to; v -= 13) for (const side of [-1, 1]) {
    const u = side * (half - 1.6)
    trees.push({ at: [u, v], high: 7.6 + random() * 1.8, wide: 1.9 + random() * 0.4, tint: new Color().setRGB(0.88, 1 + random() * 0.12, 0.8) })
    if (v < -560) continue
    k.box('painted', [u - 1.1, y(u, v) - 0.3, v - 1.1], [u + 1.1, y(u, v) + 0.55, v + 1.1], '#a5a29b')
  }
  // somebody who looks down the walk stands 220 metres from the steps, and the trees about them have all their leaves
  const between = (least: number, most: number) => trees.filter(({ at: [, v] }) => from - v >= least && from - v < most)
  plant('birch', between(0, detail.shadows ? 110 : 160), 1)
  plant('birch', between(detail.shadows ? 110 : 160, detail.shadows ? 260 : 222), 2)
  plant('birch', between(detail.shadows ? 260 : 222, 340), 1)
  plant('birch', between(340, 2000), 0)
  // planting at the foot of the deck, and seats of stone with shrubs in them on the square before the steps
  const shrubs: { at: Spot; high: number; wide: number }[] = []
  for (let i = 0; i < WALL.length; i++) {
    const [a, b] = [behind(i, 0, 0, 0, WALL, DECK_R + 1.5), behind(i + 1, 0, 0, 0, WALL, DECK_R + 1.5)]
    if (a[2] < CV - 100 && Math.max(Math.abs(a[0]), Math.abs(b[0])) < 46 && Math.abs((a[0] + b[0]) / 2) < 26) continue
    alongLine(k, 'hedge', [a[0], a[2], b[0], b[2]], () => STREET, { high: 1.5 + (i % 3) * 0.25, thick: 2.4, colour: ['#3f6a35', '#4b7339', '#37602f'][i % 3], step: 20 })
  }
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const [u, v] = [side * (30 + i * 15), from - 12 - i * 1.5]
    k.box('painted', [u - 4, y(u, v) - 0.4, v - 1.3], [u + 4, y(u, v) + 0.5, v + 1.3], '#a5a29b')
    k.box('boards', [u - 4, y(u, v) + 0.5, v - 1.3], [u + 4, y(u, v) + 0.56, v - 0.8], '#8a5f3c')
    for (const d of [-2.6, -0.9, 0.9, 2.6]) shrubs.push({ at: [u + d, v + 0.25], high: 1.5 + random() * 0.7, wide: 0.9 + random() * 0.3 })
  }
  plant('bush', shrubs, detail.shadows ? 1 : 0)
  for (let v = from - 9.5, i = 0; v > (whole ? -620 : -460); v -= 39, i++) for (const side of [-1, 1]) {
    const u = side * (half + 2.4)
    const foot = y(u, v)
    k.lathe('skin', u, v, [[0.16, foot], [0.13, foot + 1], [0.09, foot + 11.6], [0.05, foot + 12]], '#6a6e73', detail.mouldings ? 8 : 5)
    for (const d of [-1, 1]) {
      bar(k, 'skin', [u, foot + 11.7, v], [u + d * 1.5, foot + 12.1, v], 0.05, '#6a6e73', 4)
      k.box('lit', [u + d * 1.5 - 0.45, foot + 11.98, v - 0.16], [u + d * 1.5 + 0.45, foot + 12.06, v + 0.16], '#ffe2b4', 't')
    }
    for (const [d, colour] of [[-1, PLUM], [1, CREAM]] as const) for (const way of [-1, 1]) facing(k, 'canvas', [[u + d * 0.12, foot + 5.2, v], [u + d * 0.95, foot + 5.2, v], [u + d * 0.95, foot + 8.4, v], [u + d * 0.12, foot + 8.4, v]], [u, foot, v + way * 9], colour)
    lamps.push({ u, v, y: foot + 11.7 + floor, round: false })
  }
  done()
}

/** How high somebody stands at a spot of the walk, the steps or the deck. */
function footing({ at, floor }: Stage, u: number, v: number) {
  const down = STEPS.top - v
  if (Math.abs(u - WALK.u) > STEPS.half || down > STEPS.run) return down > 0 ? at(u, v) - floor + 0.16 : DECK
  const flight = (from: number) => clamp((down - from) / 6.5)
  return DECK - (DECK - STREET) / 2 * (flight(0) + flight(8.5))
}

/**
 * Two thousand and more on their way in. Those near the two cameras are made in the round; the rest are drawn upon upright sheets that turn to whoever
 * looks (see the finish `throng`), a pair of triangles each, in the knots that people walk in.
 */
function throng(stage: Stage) {
  const { whole, detail, at } = stage
  const random = chance(1881)
  const all: Record<'position' | 'normal' | 'seat', number[]> = { position: [], normal: [], seat: [] }
  const index: number[] = []
  const somebody = (u: number, v: number, way: number) => {
    const from = all.position.length / 3
    const seed = random()
    const size = 0.93 + random() * 0.14
    for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 2.25], [-0.5, 2.25]]) {
      all.position.push(u, footing(stage, u, v), v)
      all.normal.push(0, 0.5, -0.85)
      all.seat.push(x * size, y * size, seed, way)
    }
    index.push(from, from + 1, from + 2, from, from + 2, from + 3)
  }
  const most = whole ? 2600 : detail.shadows ? 1240 : 520
  while (index.length < most * 6) {
    const many = 1 + Math.floor(random() ** 2 * 6)
    const where = random()
    // packed at the foot of the steps and upon them, thinner towards the station; some round the deck and across the square
    const v = where < 0.16 ? STEPS.top - random() * STEPS.run : where < 0.22 ? STEPS.top + 2 + random() * 22 : where < 0.34 ? WALK.from - random() * 26 : WALK.from - random() ** 1.7 * 430
    const near = WALK.from - v
    const wide = where < 0.22 ? 42 : where < 0.34 ? 96 : near < 26 ? 42 + (26 - near) * 1.4 : 2 * WALK.half - 5
    const u = (random() - 0.5) * wide
    for (let i = 0; i < many; i++) {
      const [x, z] = [u + (i % 3 - 1) * 0.72 + random() * 0.25, v + Math.floor(i / 3) * 0.9 + random() * 0.3]
      if (Math.hypot(x + 2.5, z + 388) > 24 && Math.hypot(x + 40, z + 205) > 12 && (whole || Math.min(Math.hypot(x + 2, z + 345), Math.hypot(x - 3, z + 226)) > 15)) somebody(x, z, random() < 0.05 ? 1 : 0)
    }
  }
  stage.add(shapeOf({ position: values(all.position, 3), normal: values(all.normal, 3), seat: values(all.seat, 4) }, index), { name: 'throng', finish: 'throng', receives: false })

  // knots of friends before the two cameras, each with a flag or a scarf about them
  const walk = (i: number): Pick<Guest, 'hands' | 'feet' | 'grips' | 'lean'> => {
    const f = i % 2 ? 1 : -1
    return { lean: 0.07, feet: [[-0.1, 0.08, 0.3 * f], [0.1, 0.1, -0.3 * f]], hands: [[-0.28, 0.93, -0.18 * f], [0.28, 0.93, 0.18 * f]], grips: [{ curl: 0.5 }, { curl: 0.5 }] }
  }
  const kinds: Guest[] = [
    { top: 'coat', colour: '#23272f', legs: '#33363d', skin: '#d8a888', hair: '#8f8b85', cut: 'short', hat: 'cap', scarf: 'back', ...walk(0) },
    { top: 'puffer', colour: '#4a2360', legs: '#2f3d5c', denim: true, skin: '#8a5a3e', hair: '#1b1512', cut: 'curls', ...walk(1) },
    { top: 'jumper', colour: '#c9bea6', legs: '#33415f', denim: true, skin: '#c98f6c', hair: '#6b4028', cut: 'tail', scarf: 'both', build: [0.9, 0.9, 1], ...walk(2) },
    { top: 'hoodie', colour: '#55606a', legs: '#26282e', skin: '#d8a888', hair: '#a87c4a', cut: 'short', hat: 'bobble', hatColour: PLUM, ...walk(3) },
    { top: 'denim', colour: '#3f4d66', legs: '#2a2c33', skin: '#a8714f', hair: '#241a14', cut: 'long', scarf: 'back', build: [0.9, 0.9, 1], ...walk(5) },
    { top: 'coat', colour: '#6a5a44', legs: '#2a2c33', skin: '#c98f6c', hair: '#3a2a20', cut: 'short', ...walk(4) },
  ]
  const stands: Stand[][] = kinds.map(() => [])
  /** So many friends side by side, so far to the right of somebody who looks south from a spot, and so far before them. */
  const knot = ([u, v]: Spot, right: number, before: number, many: number) => Array.from({ length: many }, (_, i): Spot => [u - right + i * 0.92, v + before - (i % 2) * 0.5])
  const [down, aside]: Spot[] = whole ? [[-2.5, -392], [-40, -205]] : [[-2, -345], [3, -226]]
  const spots = whole ? [...knot(down, 3.5, 42, 2), ...knot(down, -6, 47, 2), ...knot(down, -2.5, 59, 2), ...knot(down, 6, 54, 1), ...knot(aside, -5.4, 7.4, 2), ...knot(aside, -4.8, 12, 1), ...knot(aside, -13, 25, 1), ...knot(aside, -10.5, 10, 2)] : detail.shadows ? [...knot(down, 1.4, 17, 2), ...knot(aside, -1.4, 12, 1)] : []
  spots.forEach(([u, v], i) => stands[(i * 5 + Math.floor(i / 6)) % (whole ? kinds.length : 2)].push({ at: [u, at(u, v) + 0.18, v], turn: -0.1 + (i % 4) * 0.07 + (v > -200 ? 0.5 : 0), size: 0.95 + (i % 3) * 0.04 }))
  const by = detail.corners ? 2.8 : whole ? 3.3 : 3.6
  stands.forEach((list, i) => { if (list.length) stage.to.crowd(stage.to.shape(`friend ${i}`, () => { const clay = new Clay(); guest(clay, { ...kinds[i], seed: i * 11 + 5 }, { by, face: 1.3, legs: 1.3, most: 0.066 }); return clay.shape() }), list, { name: 'friends on the walk', frame: 'building', finish: 'cloth', casts: true, receives: true, spare: 'detail' }) })

  // flags carried over their heads, in the two colours
  const flags = new Clay()
  const { k, done } = stage.kit('flags')
  for (let i = 0; i < (whole ? 26 : detail.shadows ? 12 : 5); i++) {
    const v = WALK.from + 6 - (i + random()) * (whole ? 8.5 : 17) - (i < 2 ? 12 : 0)
    const u = (random() - 0.5) * 17
    if ([down, aside].some((eye) => Math.hypot(u - eye[0], v - eye[1]) < (whole ? 30 : 26))) continue // or it would hide everything
    const y = footing(stage, u, v)
    const [high, side] = [3.5 + random() * 1.1, random() < 0.5 ? 1 : -1]
    bar(k, 'skin', [u, y + 1.1, v], [u + side * 0.25, y + high, v], 0.018, '#cfc9bd', 3)
    const wave = random() * 9
    const point = (s: number, t: number): Point => [u + side * (0.25 + s * 1.3), y + high - 0.85 * (1 - t) - s * s * 0.3 + Math.sin(s * 5 + wave) * 0.05, v + Math.sin(s * 7 + wave) * 0.16 * s]
    for (const [t0, t1, colour] of i % 3 ? [[0, 0.5, PLUM], [0.5, 1, CREAM]] as const : [[0, 0.34, PLUM], [0.34, 0.66, CREAM], [0.66, 1, PLUM]] as const) flags.cloth([t0, t1].map((t) => Array.from({ length: 6 }, (_, j) => point(side > 0 ? j / 5 : 1 - j / 5, t))), colour, KIND.plain, (r, c) => [c * 0.3, r, 0], { thick: 0.012 })
  }
  done()
  stage.add(flags.shape(), { name: 'flags of the crowd', finish: 'cloth', receives: false, casts: false })
}

/** Stalls between the trees, under striped awnings with a light beneath them, where scarves and something hot are sold. */
function stalls(stage: Stage) {
  const { k, done } = stage.kit('stalls', { casts: true })
  const { at, floor, whole, detail } = stage
  for (let i = 0; i < (whole ? 12 : detail.shadows ? 8 : 2); i++) {
    const side = i % 2 ? 1 : -1
    const [u, v] = [side * (WALK.half + 1.1), WALK.from - 28 - Math.floor(i / 2) * 39 - (i % 2) * 6]
    const y = at(u, v) - floor + 0.16
    const [front, back] = [u - side * 1.15, u + side * 1.15]
    const box = (a: Point, b: Point, colour: string, finish = 'painted') => k.box(finish, [Math.min(a[0], b[0]), a[1], a[2]], [Math.max(a[0], b[0]), b[1], b[2]], colour)
    box([front, y, v - 2], [front + side * 0.5, y + 0.95, v + 2], i % 3 ? PLUM : '#3c4a3a', 'boards')
    box([front - side * 0.08, y + 0.95, v - 2.1], [front + side * 0.6, y + 1.02, v + 2.1], '#b59a74')
    box([back - side * 0.06, y, v - 2], [back, y + 2.5, v + 2], '#4a4640')
    for (const e of [-2, 2]) for (const x of [front, back]) bar(k, 'skin', [x, y, v + e], [x, y + 2.6, v + e], 0.035, '#b8b4aa', 4)
    const n = 8
    for (let j = 0; j < n; j++) { // the awning, and its edge that hangs down
      const [a, b] = [v - 2.2 + j * 4.4 / n, v - 2.2 + (j + 1) * 4.4 / n]
      const colour = j % 2 ? CREAM : PLUM
      const [f, r] = [u - side * 1.75, u + side * 1.3]
      const above: [Point, Point, Point, Point] = [[f, y + 2.45, a], [f, y + 2.45, b], [r, y + 3.05, b], [r, y + 3.05, a]]
      facing(k, 'canvas', above, [u, y + 9, v], colour)
      facing(k, 'canvas', above, [u, y, v], colour)
      facing(k, 'canvas', [[f, y + 2.2, a], [f, y + 2.2, b], [f, y + 2.45, b], [f, y + 2.45, a]], [f - side * 9, y + 2, v], colour)
    }
    k.box('lit', [u - 0.06, y + 2.5, v - 1.7], [u + 0.06, y + 2.56, v + 1.7], '#ffd9a0')
    facing(k, 'lit', [[back - side * 0.08, y + 1.05, v - 1.9], [back - side * 0.08, y + 1.05, v + 1.9], [back - side * 0.08, y + 2.4, v + 1.9], [back - side * 0.08, y + 2.4, v - 1.9]], [front, y + 1, v], '#8a5a30')
    for (let j = 0; j < 9; j++) { // scarves on their rail, or urns and cups
      const z = v - 1.7 + j * 0.42
      if (i % 3) for (let m = 0; m < 4; m++) facing(k, 'skin', [[back - side * 0.14, y + 1.15 + m * 0.3, z], [back - side * 0.14, y + 1.15 + m * 0.3, z + 0.2], [back - side * 0.14, y + 1.45 + m * 0.3, z + 0.2], [back - side * 0.14, y + 1.45 + m * 0.3, z]], [front, y + 1, v], (m + (j % 3 ? 1 : 0)) % 2 ? CREAM : PLUM)
      else if (j % 3 === 0) k.lathe('gilt', u - side * 0.9, z, [[0.16, y + 1.02], [0.17, y + 1.4], [0.06, y + 1.5]], '#b08a55', 8)
    }
  }
  done()
}

/** The bronze of a footballer with folded arms, who looks down the walk. */
function statue(stage: Stage) {
  const [u, v] = [CU - 3, STEPS.top + 9]
  const { k, done } = stage.kit('statue', { casts: true })
  k.box('ashlar', [u - 1.5, DECK, v - 1.5], [u + 1.5, DECK + 0.35, v + 1.5], '#8d8a84')
  k.box('ashlar', [u - 1.1, DECK + 0.35, v - 1.1], [u + 1.1, DECK + 2.3, v + 1.1], '#a9a59c')
  k.box('ashlar', [u - 1.25, DECK + 2.3, v - 1.25], [u + 1.25, DECK + 2.5, v + 1.25], '#8d8a84', '')
  done()
  const s = new Soft()
  s.place = { at: [u, DECK + 2.5, v], turn: Math.PI, size: 2 }
  const BRONZE = '#8a6d48'
  person(s, { top: BRONZE, legs: BRONZE, shorts: '#7d6240', socks: '#826644', skin: '#97784f', hair: '#745a3a', shoes: '#6c5436', coat: false }, { feet: [[-0.15, 0.07, 0.05], [0.15, 0.07, -0.03]], hands: [[0.13, 1.25, 0.17], [-0.13, 1.3, 0.2]], elbows: [[-1, -0.6, 0.5], [1, -0.6, 0.5]] }, stage.detail.mouldings ? 14 : 5)
  s.egg([0.18, 0.13, 0.28], [0.12, 0.12, 0.12], BRONZE, 10, 6)
  stage.add(s.shape(), { name: 'statue', finish: 'skin', casts: true, receives: true })
}

export function outside(stage: Stage) {
  wall(stage)
  deck(stage)
  walk(stage)
  stalls(stage)
  throng(stage)
  statue(stage)
}

/** The ground between the blocks: paved squares, lawns and the streets that cross the walk. */
export function paintQuarter(pen: Pen) {
  const [x0, x1, z0] = [-262, 262, -494]
  pen.fillStyle = '#85837d'
  pen.fillRect(x0, z0, x1 - x0, STEPS.top - z0 + 60)
  const random = chance(77)
  for (const side of [-1, 1]) for (let v = z0 + 12; v < STEPS.top - 30; v += 62) for (let i = 0; i < 4; i++) {
    const u = side * (28 + i * 58)
    pen.fillStyle = ['#62783a', '#5b7236', '#6a7d40'][Math.floor(random() * 3)]
    pen.fillRect(Math.min(u, u + side * 46), v, 46, 22 + random() * 20)
  }
  for (const [u, v, wide, deep] of '-262 -372 524 9/-262 -214 524 11/58 -494 9 290/-76 -494 9 290/-262 -494 9 560/250 -494 9 560'.split('/').map((each) => each.split(' ').map(Number))) {
    pen.fillStyle = '#b3afa6'
    pen.fillRect(u - 2, v - 2, wide + 4, deep + 4)
    pen.fillStyle = '#4b4c51'
    pen.fillRect(u, v, wide, deep)
  }
}

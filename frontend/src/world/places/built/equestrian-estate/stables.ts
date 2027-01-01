import type { Point, Spot } from '../../kit/building/Faces'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { BACK, BESIDE, BOXES, DEEP, DOOR, DRESSED, EAVES, FRONT, IRON, LEFT, PIER, RANGE, RIDGE, RIGHT, RISE, SAGE, SLATE, STONE, TOWER, WIDE } from './measures'
import { bar, pole, slates, turned } from './shapes'
import { shade } from './tones'

export const RUBBLE = 'cotswold'

/** Boards that stand side by side, on part of a wall. */
function planks({ k }: Work, W: Wall, s0: number, s1: number, y0: number, y1: number, out: number, colour: string) {
  k.quad('boards', W.at(s1, y0, out), W.at(s0, y0, out), W.at(s0, y1, out), W.at(s1, y1, out), colour, [[y0, s1], [y0, s0], [y1, s0], [y1, s1]])
}

/** One leaf of a stable door: upright boards within a frame, and the iron across it. */
function leaf(work: Work, W: Wall, s0: number, s1: number, y0: number, y1: number, out: number, tone = SAGE) {
  const { k } = work
  k.block('gloss', W, s0, s1, y0, y1, out - 0.05, out, tone)
  planks(work, W, s0, s1, y0, y1, out + 0.003, tone)
  const edge = shade(tone, 1.14)
  for (const [a, b, c, d] of [[s0, s1, y0, y0 + 0.13], [s0, s1, y1 - 0.13, y1], [s0, s0 + 0.11, y0 + 0.13, y1 - 0.13], [s1 - 0.11, s1, y0 + 0.13, y1 - 0.13]]) k.block('gloss', W, a, b, c, d, out, out + 0.022, edge)
  if (!k.fine) return
  for (const y of [y0 + 0.22, y1 - 0.24]) k.block('iron', W, s1 - 0.52, s1 + 0.03, y, y + 0.05, out + 0.022, out + 0.032, IRON)
  k.block('iron', W, s0 - 0.07, s0 + 0.16, (y0 + y1) / 2, (y0 + y1) / 2 + 0.04, out + 0.024, out + 0.05, IRON)
}

/** A loose box as the yard sees it: dressed stone round the door, the lower leaf bolted, the upper hooked back, and straw in the lamplight behind. */
function box(work: Work, W: Wall, s: number) {
  const { k } = work
  const [a, b] = [s - DOOR.wide / 2, s + DOOR.wide / 2]
  const THICK = 0.42
  // the stones at the sides of the door run through the wall, long and short by turns
  for (const [edge, way] of [[a, -1], [b, 1]] as const) {
    k.quad('ashlar', W.at(edge, 0, way < 0 ? -THICK : 0), W.at(edge, 0, way < 0 ? 0 : -THICK), W.at(edge, DOOR.high, way < 0 ? 0 : -THICK), W.at(edge, DOOR.high, way < 0 ? -THICK : 0), shade(DRESSED, 0.86))
    for (let i = 0; i < 5; i++) {
      const long = i % 2 ? 0.34 : 0.2
      k.block('dressing', W, way < 0 ? edge - long : edge, way < 0 ? edge : edge + long, i * 0.45 + 0.008, (i + 1) * 0.45 - 0.008, -0.02, 0.018, shade(DRESSED, 0.94 + (i * 7 % 3) * 0.05))
    }
  }
  k.block('dressing', W, a - 0.3, b + 0.3, DOOR.high, DOOR.high + 0.33, -THICK, 0.022, DRESSED)
  // the box itself: three boarded walls, a ceiling and a bed of straw
  const [l, r, deep, high] = [s - 1.6, s + 1.6, -3.7, 2.62]
  const warm = '#8a6340'
  k.face('boxlight', W, l, r, 0, high, deep, warm)
  k.quad('boxlight', W.at(l, 0, deep), W.at(l, 0, -THICK), W.at(l, high, -THICK), W.at(l, high, deep), shade(warm, 0.8))
  k.quad('boxlight', W.at(r, 0, -THICK), W.at(r, 0, deep), W.at(r, high, deep), W.at(r, high, -THICK), shade(warm, 0.8))
  k.quad('boxlight', W.at(r, 0.06, -0.02), W.at(l, 0.06, -0.02), W.at(l, 0.3, deep), W.at(r, 0.3, deep), '#b08c4a')
  k.quad('boxlight', W.at(l, high, -THICK), W.at(r, high, -THICK), W.at(r, high, deep), W.at(l, high, deep), shade(warm, 0.6))
  leaf(work, W, a + 0.01, b - 0.01, 0.05, DOOR.half, -0.06)
  k.block('iron', W, a, b, DOOR.half, DOOR.half + 0.03, -0.12, -0.02, IRON)
  leaf(work, W, a - 0.42 - DOOR.wide + 0.04, a - 0.42, DOOR.half + 0.05, DOOR.high - 0.03, 0.09)
  if (!k.fine) return
  // the ring where somebody ties up a horse
  const ring = (i: number): Point => W.at(b + 0.62 + Math.sin(i / 8 * 6.283) * 0.065, 1.52 + Math.cos(i / 8 * 6.283) * 0.065, 0.045)
  pole(k, 'iron', W.at(b + 0.62, 1.6, 0), W.at(b + 0.62, 1.58, 0.06), 0.016, IRON, 5)
  for (let i = 0; i < 8; i++) pole(k, 'iron', ring(i), ring(i + 1), 0.009, IRON, 4)
}

/** A wall towards the yard, whole but for its doors. */
function yardWall(work: Work, W: Wall, doors: readonly number[], high = EAVES) {
  const { k } = work
  let from = 0
  for (const s of [...doors].sort((a, b) => a - b)) {
    const [a, b] = [s - DOOR.wide / 2, s + DOOR.wide / 2]
    k.face(RUBBLE, W, from, a, -0.6, high, 0, STONE)
    k.face(RUBBLE, W, a, b, DOOR.high, high, 0, STONE)
    k.face('ashlar', W, a, b, -0.6, 0.05, -0.02, shade(DRESSED, 0.85))
    box(work, W, s)
    from = b
  }
  k.face(RUBBLE, W, from, W.length, -0.6, high, 0, STONE)
}

/** A window of two lights in a dressed frame. */
function dressedWindow({ k }: Work, W: Wall, { s, w, y0, y1 }: Opening, lights: number) {
  const EDGE = 0.17
  for (const [a, b, c, d] of [[s - w / 2 - EDGE, s + w / 2 + EDGE, y1, y1 + 0.2], [s - w / 2 - EDGE - 0.03, s + w / 2 + EDGE + 0.03, y0 - 0.15, y0], [s - w / 2 - EDGE, s - w / 2, y0, y1], [s + w / 2, s + w / 2 + EDGE, y0, y1]]) k.block('dressing', W, a, b, c, d, -0.02, 0.03, DRESSED)
  for (let i = 1; i < lights; i++) { const at = s - w / 2 + w * i / lights; k.block('dressing', W, at - 0.055, at + 0.055, y0, y1, -0.16, -0.02, DRESSED) }
  if (k.fine && lights > 1) k.block('dressing', W, s - w / 2 - 0.34, s + w / 2 + 0.34, y1 + 0.2, y1 + 0.28, -0.01, 0.1, DRESSED)
}
const glazed = (s: number, w: number, y0: number, h: number, nx: number, ny: number): Opening => ({ s, w, y0, y1: y0 + h, nx, ny, type: 5, recess: 0.16, sill: false, floor: 0 })

/** Long and short stones up a corner, on both of its faces. */
export function corner({ k }: Work, [u, v]: Spot, [p, q]: readonly [number, number], y0: number, y1: number) {
  const step = 0.45
  for (let y = y0, i = 0; y < y1 - 0.1; y += step, i++) {
    const [a, b] = i % 2 ? [0.62, 0.32] : [0.32, 0.62]
    const top = Math.min(y + step, y1) - 0.012
    const out = 0.018
    const [u0, u1] = [u - p * a, u + p * out].sort((m, n) => m - n)
    const [v0, v1] = [v - q * b, v + q * out].sort((m, n) => m - n)
    k.box('dressing', [u0, y + 0.006, v0], [u1, top, v1], shade(DRESSED, 0.92 + (i * 5 % 4) * 0.035), '')
  }
}

const UP = Math.hypot(RANGE / 2, RISE)
/** The ways up the two slopes of a range that stands across the view, and of one that runs towards it. */
const [UPS, LIES] = [RISE / UP, RANGE / 2 / UP]

/** The end of a range: its gable, the coping along it, a kneeler at each foot and a ball on its tip. */
function gable(work: Work, a: Spot, b: Spot, windows: readonly [Opening, number][], ball: boolean) {
  const { k } = work
  const W = wall(a, b)
  const [half, tip] = [W.length / 2, EAVES + RISE]
  k.front(RUBBLE, W, -0.6, EAVES, windows.filter(([each]) => each.y1 < EAVES).map(([each]) => each), STONE)
  // over the eaves the wall narrows; the small window stands in the middle of it
  const upper = windows.find(([each]) => each.y0 > EAVES)?.[0]
  const at = (s: number, y: number): Point => W.at(s, y, 0)
  const width = (y: number) => half * (1 - (y - EAVES) / RISE)
  const band = (y0: number, y1: number, s0: (y: number) => number, s1: (y: number) => number) => k.quad(RUBBLE, at(s1(y0), y0), at(s0(y0), y0), at(s0(y1), y1), at(s1(y1), y1), STONE, [[-s1(y0), y0], [-s0(y0), y0], [-s0(y1), y1], [-s1(y1), y1]])
  const [left, right] = [(y: number) => half - width(y), (y: number) => half + width(y)]
  if (upper) {
    band(EAVES, upper.y0, left, right)
    band(upper.y0, upper.y1, left, () => upper.s - upper.w / 2)
    band(upper.y0, upper.y1, () => upper.s + upper.w / 2, right)
    k.opening(W, upper)
    band(upper.y1, tip, left, right)
  } else band(EAVES, tip, left, right)
  for (const [each, lights] of windows) dressedWindow(work, W, each, lights)
  const inward = -0.14
  const run = Math.hypot(half, RISE)
  for (const side of [-1, 1]) {
    const pieces = k.fine ? 5 : 1
    for (let i = 0; i < pieces; i++) {
      const point = (t: number): Point => { const [u, y, v] = W.at(half + side * (half + 0.05) * (1 - t), EAVES - 0.03 + (RISE + 0.06) * t, inward); return [u, y + 0.055, v] }
      const gap = 0.006 / run
      bar(k, 'dressing', point(i / pieces + gap), point((i + 1) / pieces - gap), 0.36, 0.15, shade(DRESSED, 0.96 + (i * 3 % 4) * 0.03), [side * W.way[0] * RISE, half, side * W.way[1] * RISE])
    }
    const s = half + side * (half - 0.06)
    k.block('dressing', W, s - 0.22, s + 0.22, EAVES - 0.34, EAVES + 0.16, -0.32, 0.07, DRESSED)
  }
  const [u, , v] = W.at(half, 0, inward)
  const sides = k.fine ? 12 : 7
  k.box('dressing', [u - 0.2, tip - 0.1, v - 0.2], [u + 0.2, tip + 0.34, v + 0.2], DRESSED)
  if (ball) turned(k, 'dressing', u, v, [[0.13, tip + 0.34], [0.07, tip + 0.42], [0.08, tip + 0.46], [0.19, tip + 0.56], [0.22, tip + 0.68], [0.19, tip + 0.8], [0.08, tip + 0.89], [0, tip + 0.91]], DRESSED, sides)
}

function roofs(work: Work) {
  const { k, random } = work
  const middle = (WIDE + RIGHT) / 2
  const back = (BACK - DEEP) / 2
  const half = RANGE / 2
  for (const side of [-1, 1]) {
    // the two slopes of a side range, which end in a valley where they meet the back one
    const end = FRONT - 0.3
    const valley = (t: number) => -DEEP - half * t
    const inner = { foot: [side * WIDE, EAVES, 0] as Point, along: [0, 0, side] as Point, up: [side * LIES, UPS, 0] as Point }
    const outer = { foot: [side * (WIDE + RANGE), EAVES, 0] as Point, along: [0, 0, -side] as Point, up: [-side * LIES, UPS, 0] as Point }
    for (const [slope, way] of [[inner, side], [outer, -side]] as const) slates(k, random, { ...slope, long: UP, from: (t) => (way > 0 ? valley(t) : -end), to: (t) => (way > 0 ? end : -valley(t)) }, SLATE)
    // the corner of the back range that stands beyond that valley
    const edge = RIGHT - 0.3
    slates(k, random, { foot: [0, EAVES, -DEEP], along: [1, 0, 0], up: [0, UPS, -LIES], long: UP, from: (t) => (side > 0 ? Math.min(edge, RIGHT - half * t) : -edge), to: (t) => (side > 0 ? edge : Math.max(-edge, -RIGHT + half * t)) }, SLATE)
    // and between the valleys on either side of the tower
    const tower = TOWER.half
    slates(k, random, { foot: [0, EAVES, -DEEP], along: [1, 0, 0], up: [0, UPS, -LIES], long: UP, from: (t) => (side > 0 ? tower : -WIDE - half * t), to: (t) => (side > 0 ? WIDE + half * t : -tower) }, SLATE)
    slates(k, random, { foot: [0, EAVES, BACK], along: [-1, 0, 0], up: [0, UPS, LIES], long: UP, from: () => (side > 0 ? -edge : tower), to: () => (side > 0 ? -tower : edge) }, SLATE)
    const ridge = (a: Point, b: Point) => {
      const long = Math.hypot(b[0] - a[0], b[2] - a[2])
      const pieces = k.fine ? Math.round(long / 0.5) : 1
      const at = (t: number): Point => [a[0] + (b[0] - a[0]) * t, EAVES + RISE + 0.03 + (k.fine ? (Math.round(t * pieces) % 2) * 0.008 : 0), a[2] + (b[2] - a[2]) * t]
      for (let i = 0; i < pieces; i++) bar(k, 'dressing', at(i / pieces + 0.002), at((i + 1) / pieces - 0.002), 0.3, 0.13, shade(RIDGE, 0.9 + random() * 0.16))
    }
    ridge([side * middle, 0, FRONT - 0.3], [side * middle, 0, back])
    ridge([side * edge, 0, back], [side * tower, 0, back])
    // lead lies in the valleys
    for (const u of [WIDE, RIGHT]) bar(k, 'lead', [side * u, EAVES + 0.03, -DEEP], [side * middle, EAVES + RISE + 0.03, back], 0.2, 0.05, '#6c7073', [0, 1, 0], false)
  }
}

/** What stands over the eaves on the side of the yard: a board against the weather, for there are no gutters. */
function eaves({ k }: Work, W: Wall, s0: number, s1: number) {
  k.block('ashlar', W, s0, s1, EAVES - 0.16, EAVES - 0.01, -0.05, 0.06, shade(DRESSED, 0.84))
}

export function stables(work: Work) {
  const { k, lamps } = work
  k.group = 'own stables'
  k.trim = { finish: 'dressing', colour: DRESSED, reveal: shade(DRESSED, 0.8) }
  const out = glazed
  for (const side of [-1, 1]) {
    // towards the yard, clockwise round each range
    const inner = side < 0 ? wall([-WIDE, -DEEP], [-WIDE, FRONT]) : wall([WIDE, FRONT], [WIDE, -DEEP])
    yardWall(work, inner, BOXES.map((v) => (side < 0 ? v + DEEP : FRONT - v)))
    eaves(work, inner, 0, inner.length)
    const outer = side < 0 ? wall([LEFT, FRONT], [LEFT, -DEEP]) : wall([RIGHT, -DEEP], [RIGHT, FRONT])
    const small = BOXES.map((v) => out(side < 0 ? FRONT - v : v + DEEP, 0.9, 1.45, 0.7, 2, 2))
    k.front(RUBBLE, outer, -0.6, EAVES, small, STONE)
    for (const each of small) dressedWindow(work, outer, each, 1)
    eaves(work, outer, side < 0 ? 0.3 : 0, side < 0 ? outer.length : outer.length - 0.3)
    const [a, b]: [Spot, Spot] = side < 0 ? [[LEFT, FRONT], [-WIDE, FRONT]] : [[WIDE, FRONT], [RIGHT, FRONT]]
    // the front gables have a window of two lights and a tiny one over it
    gable(work, b, a, [[out(RANGE / 2, 1.3, 0.95, 0.95, 4, 3), 2], [out(RANGE / 2, 0.6, 3.45, 0.7, 2, 2), 1]], true)
    const ends: [Spot, Spot] = side < 0 ? [[LEFT, -DEEP], [LEFT, BACK]] : [[RIGHT, BACK], [RIGHT, -DEEP]]
    gable(work, ends[0], ends[1], [[out(RANGE / 2, 0.9, 1.45, 0.7, 2, 2), 1]], false)
    // where the range is deeper than the tower its end shows
    const [near, far, tall] = [TOWER.v - TOWER.half, BACK, EAVES + RISE * (TOWER.v - TOWER.half - BACK) / (RANGE / 2)]
    const u = side * TOWER.half
    const end: Point[] = [[u, -0.6, near], [u, -0.6, far], [u, EAVES, far], [u, tall, near]]
    k.quad(RUBBLE, ...(side > 0 ? [end[1], end[0], end[3], end[2]] : end) as [Point, Point, Point, Point], STONE, (side > 0 ? [1, 0, 3, 2] : [0, 1, 2, 3]).map((i): Spot => [end[i][2], end[i][1]]))
    const rear = side < 0 ? wall([LEFT, BACK], [-TOWER.half, BACK]) : wall([TOWER.half, BACK], [RIGHT, BACK])
    const windows = [2.9, 7.6].map((s) => out(side < 0 ? s : rear.length - s, 0.9, 1.45, 0.7, 2, 2))
    k.front(RUBBLE, rear, -0.6, EAVES, windows, STONE)
    for (const each of windows) dressedWindow(work, rear, each, 1)
    eaves(work, rear, 0, rear.length)
    const face = side < 0 ? wall([-TOWER.half, -DEEP], [-WIDE, -DEEP]) : wall([WIDE, -DEEP], [TOWER.half, -DEEP])
    yardWall(work, face, [side < 0 ? -TOWER.half - BESIDE[0] : WIDE - BESIDE[1]])
    eaves(work, face, 0, face.length)
    corner(work, [side * RIGHT, FRONT], [side, 1], 0, EAVES - 0.36)
    corner(work, [side * WIDE, FRONT], [-side, 1], 0, EAVES - 0.36)
    corner(work, [side * RIGHT, BACK], [side, -1], 0, EAVES - 0.36)
    for (const v of [-2.55, 1.55]) lantern(work, [side * (WIDE - 0.34), v], 2.35, [side, 0])
    lantern(work, [side * 2.02, TOWER.v + TOWER.half + 0.34], 3, [0, -1])
  }
  roofs(work)
  k.group = 'own gateway'
  for (const side of [-1, 1]) {
    const [u, v] = [side * PIER.u, PIER.v]
    k.box(RUBBLE, [u - 0.375, -0.6, v - 0.375], [u + 0.375, PIER.high, v + 0.375], STONE)
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) corner(work, [u + a * 0.375, v + b * 0.375], [a, b], 0, PIER.high)
    k.sweep('dressing', [[u - 0.375, v - 0.375], [u + 0.375, v - 0.375], [u + 0.375, v + 0.375], [u - 0.375, v + 0.375]], [[0, PIER.high], [0.1, PIER.high + 0.05], [0.1, PIER.high + 0.16], [0.02, PIER.high + 0.24], [-0.375, PIER.high + 0.34]], DRESSED)
    lamps.push({ u, v, y: PIER.high + 0.62, round: false })
    k.lathe('iron', u, v, [[0.12, PIER.high + 0.3], [0.05, PIER.high + 0.38]], IRON, 6)
    hat(work, u, v, PIER.high + 0.86)
    // the low wall, with its top rounded off
    const [a, b] = [side * (PIER.u + 0.375), side * WIDE].sort((m, n) => m - n)
    const half = 0.225
    k.box(RUBBLE, [a, -0.6, v - half], [b, 1, v + half], STONE, 'bt')
    const turns = k.fine ? 6 : 3
    for (let i = 0; i < turns; i++) {
      const spot = (n: number): [number, number] => { const t = n / turns * Math.PI; return [1 + Math.sin(t) * 0.14, v + Math.cos(t) * (half + 0.03)] }
      const [[y0, v0], [y1, v1]] = [spot(i), spot(i + 1)]
      const facing = (n: number): Point => { const t = n / turns * Math.PI; return [0, Math.sin(t), Math.cos(t)] }
      k.quad('dressing', [a, y0, v0], [b, y0, v0], [b, y1, v1], [a, y1, v1], shade(DRESSED, 0.94), undefined, [facing(i), facing(i), facing(i + 1), facing(i + 1)])
    }
  }
}

/** The tin hat over a lantern, whose glass the kit makes, and its frame. */
function hat({ k }: Work, u: number, v: number, y: number) {
  // the bars round its glass, which the kit makes 0.46 high and narrower at its foot
  if (k.fine) for (let i = 0; i < 6; i++) { const [p, q] = [Math.sin((i + 0.5) * Math.PI / 3), Math.cos((i + 0.5) * Math.PI / 3)]; pole(k, 'iron', [u + p * 0.125, y - 0.47, v + q * 0.125], [u + p * 0.205, y, v + q * 0.205], 0.011, IRON, 4) }
  k.lathe('iron', u, v, [[0.25, y - 0.03], [0.23, y + 0.02], [0.07, y + 0.15], [0.03, y + 0.2], [0, y + 0.24]], IRON, 6)
}
/** A lantern on an iron arm, which comes out of the wall at its back. */
function lantern(work: Work, [u, v]: Spot, y: number, [p, q]: readonly [number, number]) {
  const { k, lamps } = work
  lamps.push({ u, v, y, round: false })
  hat(work, u, v, y + 0.24)
  k.lathe('iron', u, v, [[0.05, y - 0.3], [0.13, y - 0.23]], IRON, 6)
  bar(k, 'iron', [u + p * 0.34, y + 0.5, v + q * 0.34], [u, y + 0.5, v], 0.035, 0.035, IRON)
  bar(k, 'iron', [u + p * 0.34, y + 0.15, v + q * 0.34], [u + p * 0.05, y + 0.48, v + q * 0.05], 0.025, 0.025, IRON)
  bar(k, 'iron', [u, y + 0.44, v], [u, y + 0.52, v], 0.03, 0.03, IRON, [1, 0, 0])
}

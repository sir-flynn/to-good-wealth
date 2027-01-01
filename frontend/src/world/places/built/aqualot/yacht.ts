import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { BROW, COVER, FALLS, half, type Half, LENGTH, MAIN, PAD, PLATFORM, QUARTER, raked, RISE, sheer, STAIR, THIRD, TOP, UPPER, waveEdge, WAVES, WINDOW } from './lines'
import { COLOURS as C, deck, MIDSHIPS, rich } from './ship'
import { clockwise, grown, shell, under } from './skin'

/** How finely her curves are drawn: stations along the hull, and points along half a deck. */
const fineness = (work: Work) => (work.whole ? { stations: 80, points: 34 } : rich(work) ? { stations: 52, points: 24 } : { stations: 28, points: 15 })

/** A spot on her side, `out` from it, at her own length and height. */
const side = (x: number, y: number, way: number, out = 0): Point => [raked(x, y) - MIDSHIPS, y, way * Math.max(0, half(x, y) + out)]
/** The way her side faces there. */
function outward(x: number, y: number, way: number): Point {
  const [a, b, c, d] = [side(Math.max(0, x - 0.6), y, way), side(Math.min(LENGTH, x + 0.6), y, way), side(x, y - 0.4, way), side(x, y + 0.4, way)]
  const [p, q] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]]
  const n: Point = [(p[1] * q[2] - p[2] * q[1]) * way, (p[2] * q[0] - p[0] * q[2]) * way, (p[0] * q[1] - p[1] * q[0]) * way]
  const long = Math.hypot(...n) || 1
  return [n[0] / long, n[1] / long, n[2] / long]
}

/** A strip of her side between two heights, each told for a place along her. */
function strake({ k }: Work, finish: string, colour: string, xs: readonly number[], low: (x: number) => number, high: (x: number) => number, rows: number, out = 0) {
  for (const way of [-1, 1]) for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < rows; j++) {
    const at = (x: number, r: number) => {
      const y = low(x) + (high(x) - low(x)) * r / rows
      return { spot: side(x, y, way, out), faces: outward(x, y, way), metres: [x, y] as Spot }
    }
    const [a, b, c, d] = [at(xs[i], j), at(xs[i + 1], j), at(xs[i + 1], j + 1), at(xs[i], j + 1)]
    const four = way > 0 ? [a, b, c, d] : [b, a, d, c]
    k.quad(finish, four[0].spot, four[1].spot, four[2].spot, four[3].spot, colour, four.map(({ metres }) => metres), four.map(({ faces }) => faces))
  }
}

/** Stations from one to another, closer together towards both ends. */
const along = (from: number, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => from + (to - from) * (0.5 * i / count + 0.5 * (0.5 - 0.5 * Math.cos(Math.PI * i / count))))

/** The colour that tells the finish of rooms how brightly they are lit, and how high they are, of which the green holds four metres and the blue what is more. */
const lights = (lit: number, high: number) => `#${new Color().setRGB(lit, Math.min(1, high / 4), Math.max(0, high / 4 - 1)).getHexString()}`

function hull(work: Work) {
  const { k } = work
  const whole = rich(work)
  const xs = along(QUARTER, LENGTH, fineness(work).stations)
  strake(work, 'hull', C.boot, xs, () => -1.2, () => 0.5, 1)
  // the knuckle: a fine hard line, with the topsides above it a little proud
  const knuckle = (x: number) => sheer(x) - 1.35 - 1.1 * Math.max(0, Math.min(1, (x - 84) / 22))
  const low = (x: number) => Math.max(0.8, knuckle(x))
  strake(work, 'hull', C.hull, xs, () => 0.5, low, whole ? 8 : 4)
  strake(work, 'hull', C.hull, xs, low, sheer, whole ? 2 : 1, 0.06)
  strake(work, 'hull', C.boot, along(26, 108, whole ? 44 : 16), (x) => knuckle(x) - 0.03, (x) => knuckle(x) + 0.09, 1, 0.08)
  // the top of her side and its inner face, which shows wherever somebody looks down on her or up her stern
  const THICK = 0.34
  for (const way of [-1, 1]) for (let i = 0; i < xs.length - 1; i++) {
    const [x0, x1] = [xs[i], Math.min(xs[i + 1], WINDOW)]
    if (x0 >= WINDOW) continue
    const at = (x: number, out: number, y = sheer(x)): Point => { const [u, , v] = side(x, sheer(x), way, out); return [u, y, v] }
    const floor = (x: number) => (x < 24 ? 1 : MAIN - 0.1)
    const [a, b, c, d, e, f] = [at(x0, 0.06), at(x1, 0.06), at(x0, -THICK), at(x1, -THICK), at(x0, -THICK, Math.min(sheer(x0), floor(x0))), at(x1, -THICK, Math.min(sheer(x1), floor(x1)))]
    const [top, colour] = x0 < 44 ? ['teak', C.teak] : ['house', C.house]
    if (way > 0) {
      k.quad(top, a, b, d, c, colour, [[x0, 0], [x1, 0], [x1, THICK], [x0, THICK]])
      k.quad('hull', f, e, c, d, C.hull)
    } else {
      k.quad(top, b, a, c, d, colour, [[x1, 0], [x0, 0], [x0, THICK], [x1, THICK]])
      k.quad('hull', e, f, d, c, C.hull)
    }
  }
  cabins(work)
  portholes(work)
  if (!whole) return
  // two doors in her side for the boats, which show only as joints, and a pocket for the anchor
  const line = (x0: number, x1: number, y0: number, y1: number) => strake(work, 'hull', '#b9b7b1', [x0, (x0 + x1) / 2, x1], () => y0, () => y1, 1, 0.025)
  for (const [x0, x1] of [[22, 29.5], [66, 75]]) {
    for (const y of [1, 2.35]) line(x0, x1, y, y + 0.04)
    for (const x of [x0, x1]) line(x, x + 0.05, 1, 2.39)
  }
  strake(work, 'hull', C.steel, [99.6, 100.5, 101.4], () => 4.1, () => 5.3, 1, 0.03)
  strake(work, 'hull', '#23272b', [99.75, 100.5, 101.25], () => 4.22, () => 5.18, 1, 0.05)
  // the anchor, drawn home in it on the other side and its stock on this
  for (const way of [-1, 1]) bar(work, side(100.5, 4.3, way, 0.12), side(100.5, 5.05, way, 0.1), 0.12, '#70757a')
}

/** The long strip of windows of the cabins, which narrows to a point at either end, in a fine rim of steel. */
function cabins(work: Work) {
  const { k } = work
  const [from, to, middle, high] = [40, 87, 6.55, 1.15]
  const xs = along(from, to, rich(work) ? 40 : 14)
  const reach = (x: number) => high * Math.min(1, Math.max(0, (x - from) / 9)) ** 0.6 * Math.min(1, Math.max(0, (to - x) / 5)) ** 0.6
  strake(work, 'hull', C.steel, xs, (x) => middle - reach(x) - 0.06, (x) => middle + reach(x) + 0.06, 1, 0.03)
  for (const way of [-1, 1]) for (let i = 0; i < xs.length - 1; i++) {
    const at = (x: number, up: number) => { const y = middle + up * reach(x); return { spot: side(x, y, way, 0.05), faces: outward(x, y, way), metres: [x + (way + 1) * 50, y - middle + high] as Spot } }
    const four = way > 0 ? [at(xs[i], -1), at(xs[i + 1], -1), at(xs[i + 1], 1), at(xs[i], 1)] : [at(xs[i + 1], -1), at(xs[i], -1), at(xs[i], 1), at(xs[i + 1], 1)]
    k.quad('rooms', four[0].spot, four[1].spot, four[2].spot, four[3].spot, lights(0.4, high * 2), four.map(({ metres }) => metres), four.map(({ faces }) => faces))
  }
}

/** Fifteen round windows a side, low down, each with its rim. */
function portholes(work: Work) {
  const { k } = work
  const n = rich(work) ? 16 : 8
  for (const way of [-1, 1]) for (let i = 0; i < 15; i++) {
    const [x, y] = [33 + i * 3.7, 3.1]
    const round = (w: number, h: number, out: number): Point[] => Array.from({ length: n }, (_, m) => {
      const a = (m + 0.5) / n * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      return side(x + Math.sign(c) * Math.abs(c) ** 0.6 * w, y + Math.sign(s) * Math.abs(s) ** 0.6 * h, way, out)
    })
    const [rim, glass, middle] = [round(0.72, 0.4, 0.035), round(0.6, 0.29, 0.05), side(x, y, way, 0.05)]
    for (let m = 0; m < n; m++) {
      const [a, b] = way > 0 ? [m, (m + 1) % n] : [(m + 1) % n, m]
      k.quad('hull', rim[a], rim[b], glass[b], glass[a], C.steel)
      k.tri('strip', middle, glass[a], glass[b], i % 4 === 2 ? '#2b2e33' : '#b98d5c')
    }
  }
}

/** The platform at the water and the waves that come down to it from the pool: each a terrace lit from beneath, with water that falls down the middle and a stair on either side. */
function stern(work: Work) {
  const { k } = work
  const whole = rich(work)
  const count = work.whole ? 56 : whole ? 40 : 18
  const places = Array.from({ length: count + 1 }, (_, i) => -1 + 2 * i / count)
  const inner = (x: number) => half(x, Math.max(1, sheer(x))) - 0.32
  const at = (x: number, place: number, y: number): Point => [x - MIDSHIPS, y, place * inner(x)]
  const back = (place: number) => 0.1 + (QUARTER - 0.1) * Math.abs(place) ** 3.2
  const rim = (place: number, y: number, out = 0): Point => [back(place) - out - MIDSHIPS, y, place * (half(back(place), 1.4) + 0.02)]
  /** An upright strip between two places across her, and a level one. */
  const upright = (finish: string, colour: string, edge: (place: number, y: number) => Point, y0: number, y1: number, from: readonly number[] = places) => {
    for (let i = 0; i + 1 < from.length; i++) k.quad(finish, edge(from[i], y0), edge(from[i + 1], y0), edge(from[i + 1], y1), edge(from[i], y1), colour)
  }
  const level = (finish: string, colour: string, near: (place: number) => Point, far: (place: number) => Point, from: readonly number[] = places) => {
    for (let i = 0; i + 1 < from.length; i++) k.quad(finish, near(from[i]), near(from[i + 1]), far(from[i + 1]), far(from[i]), colour)
  }
  upright('hull', C.boot, (p, y) => rim(p, y, 0.01), -0.7, 0.42)
  upright('hull', C.hull, (p, y) => rim(p, y), 0.42, 1.3)
  upright('strip', C.strip, (p, y) => rim(p, y, 0.02), 1.12, 1.2)
  upright('teak', C.teak, (p, y) => rim(p, y, 0.04), 1.28, PLATFORM)
  level('teak', C.teak, (p) => rim(p, PLATFORM, 0.04), (p) => at(waveEdge(0, p) + 0.5, p, PLATFORM))
  const wet = Array.from({ length: (whole ? 14 : 6) + 1 }, (_, i) => (-1 + 2 * i / (whole ? 14 : 6)) * FALLS)
  const falls = (edge: (place: number) => number, top: number, low: number) => {
    for (let i = 0; i + 1 < wet.length; i++) {
      const [a, b] = [wet[i], wet[i + 1]]
      const wide = inner(edge(0))
      k.quad('pool', at(edge(a) - 0.24, a, low), at(edge(b) - 0.24, b, low), at(edge(b) - 0.06, b, top), at(edge(a) - 0.06, a, top), '#d6ecec', [[a * wide, 0], [b * wide, 0], [b * wide, 1], [a * wide, 1]])
    }
  }
  for (let n = 0; n < WAVES; n++) {
    const top = PLATFORM + (n + 1) * RISE
    const edge = (place: number) => waveEdge(n, place)
    const next = (place: number) => (n + 1 < WAVES ? waveEdge(n + 1, place) + 0.4 : 21)
    upright('house', C.house, (p, y) => at(edge(p) + 0.24, p, y), top - RISE, top - 0.12)
    upright('strip', C.strip, (p, y) => at(edge(p) + 0.14, p, y), top - 0.27, top - 0.13)
    upright('teak', C.teak, (p, y) => at(edge(p), p, y), top - 0.13, top)
    level('teak', C.teak, (p) => at(edge(p), p, top), (p) => at(next(p), p, top))
    // the water: still on each terrace, and falling over its edge
    const head = (place: number) => (n + 1 < WAVES ? next(place) - 0.66 : 19.3)
    level('pool', C.pool, (p) => at(edge(p) - 0.06, p, top + 0.05), (p) => at(head(p), p, top + 0.05), wet)
    falls(edge, top + 0.05, top - RISE + 0.05)
    for (const way of [-1, 1]) {
      const [x0, x1, v] = [edge(FALLS) - 0.04, next(FALLS) - 0.3, way * (FALLS * inner(edge(FALLS)) + 0.13)]
      k.box('slabs', [x0 - MIDSHIPS, top, v - 0.13], [x1 - MIDSHIPS, top + 0.15, v + 0.13], C.rim)
      // the stair, drawn back into the hollow of the edge, with a light under each tread and a rail beside it
      const front = edge((STAIR[0] + STAIR[1]) / 2)
      const [v0, v1] = [STAIR[0], STAIR[1]].map((s) => way * s * inner(front)).sort((a, b) => a - b)
      const treads = whole ? 6 : 3
      for (let i = 1; i < treads; i++) {
        const [u, y] = [front - (treads - i) * 0.3 - MIDSHIPS, top - RISE + RISE * i / treads]
        k.box('teak', [u, top - RISE, v0], [front + 0.3 - MIDSHIPS, y, v1], C.teak)
        if (whole) k.quad('strip', [u - 0.01, y - 0.07, v0 + 0.1], [u - 0.01, y - 0.07, v1 - 0.1], [u - 0.01, y - 0.03, v1 - 0.1], [u - 0.01, y - 0.03, v0 + 0.1], C.strip)
      }
      if (!whole) continue
      const r = way > 0 ? v0 - 0.08 : v1 + 0.08
      const [foot, high]: [Point, Point] = [[front - treads * 0.3 - MIDSHIPS, top - RISE + 0.92, r], [front + 0.2 - MIDSHIPS, top + 0.92, r]]
      bar(work, foot, high)
      bar(work, [foot[0], top - RISE, r], foot)
      bar(work, [high[0], top, r], high)
    }
  }
  // over the platform it runs in a gutter to the sea
  const gutter = wet.map((p) => p * 0.62)
  level('pool', C.pool, (p) => rim(p, PLATFORM + 0.03, 0.06), (p) => at(waveEdge(0, p) + 0.1, p, PLATFORM + 0.03), gutter)
  for (let i = 0; i + 1 < gutter.length; i++) k.quad('pool', rim(gutter[i], -0.05, 0.3), rim(gutter[i + 1], -0.05, 0.3), rim(gutter[i + 1], PLATFORM + 0.03, 0.06), rim(gutter[i], PLATFORM + 0.03, 0.06), '#d6ecec', [[gutter[i] * 6.5, 0], [gutter[i + 1] * 6.5, 0], [gutter[i + 1] * 6.5, 1.4], [gutter[i] * 6.5, 1.4]])
}

/** A thin round bar of steel between two points. */
export function bar({ k }: Work, a: Point, b: Point, r = 0.03, colour = C.steel, finish = 'hull') {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = Math.hypot(...d)
  const flat = Math.hypot(d[0], d[2])
  const [p, q]: [Point, Point] = flat < 1e-3 ? [[1, 0, 0], [0, 0, 1]] : [[-d[2] / flat, 0, d[0] / flat], [-d[0] * d[1] / flat / long, flat / long, -d[2] * d[1] / flat / long]]
  const at = (end: Point, i: number): Point => {
    const t = i * Math.PI / 2
    return [0, 1, 2].map((n) => end[n] + (p[n] * Math.cos(t) + q[n] * Math.sin(t)) * r) as unknown as Point
  }
  for (let i = 0; i < 4; i++) k.quad(finish, at(a, i + 1), at(a, i), at(b, i), at(b, i + 1), colour)
}

/** A white roof with a soft lip, its warm ceiling, a line of light under the edge, and teak on its after part. */
function roof({ k }: Work, ring: Spot[], y: number, thick: number, ceiling: readonly [inset: number, y: number]) {
  const t = thick
  shell(k, 'house', ring, [[-0.5, y], [-0.16, y + t * 0.12], [0, y + t * 0.42], [-0.03, y + t * 0.72], [-0.2, y + t]], C.house, { soft: true })
  k.cap('house', clockwise(grown(ring, -0.2)), y + t, C.house)
  under(k, 'ceiling', grown(ring, -0.5), y, '#e8c79a')
  shell(k, 'strip', grown(ring, -ceiling[0]), [[0.06, ceiling[1] - 0.05], [0, ceiling[1]]], C.strip)
}

/** A band of rooms behind glass. */
function glass({ k }: Work, ring: Spot[], y0: number, y1: number, lit: number, closed = false) {
  shell(k, 'rooms', ring, [[0, y0], [0, y1]], lights(lit, y1 - y0), { floor: y0, closed })
}

/** Glass up to the hip with a cap of teak, along a line. */
export function guard(work: Work, line: readonly Spot[], y: number) {
  const { k } = work
  const whole = rich(work)
  if (!whole) return
  let left = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const [[a, b], [c, d]] = [line[i], line[i + 1]]
    const long = Math.hypot(c - a, d - b)
    for (; left < long; left += 2.1) bar(work, [a + (c - a) * left / long, y, b + (d - b) * left / long], [a + (c - a) * left / long, y + 1, b + (d - b) * left / long], 0.022)
    left -= long
  }
  shell(k, 'glassroof', line, [[0, y + 0.04], [0, y + 1]], '#cfe0e0', { closed: false })
  shell(k, 'teak', line, [[-0.05, y + 1], [0.05, y + 1], [0.05, y + 1.05], [-0.05, y + 1.05]], C.teak, { closed: false })
}

/** The part of a deck's edge for which something holds, as one line, clockwise. */
export function edgeOf(ring: readonly Spot[], keep: (u: number, v: number) => boolean, meets = false): Spot[] {
  const own = clockwise(ring)
  const first = own.findIndex(([u, v], i) => keep(u, v) && !keep(...own[(i + own.length - 1) % own.length]))
  if (first < 0) return own
  const line = Array.from({ length: own.length }, (_, i) => own[(first + i) % own.length])
  const end = line.findIndex(([u, v]) => !keep(u, v))
  return line.slice(0, end < 0 ? line.length : meets ? end + 1 : end) // or as far as the next spot, where two parts meet
}

/** One storey of the house on the third level or the fourth: glass set back, roof, and teak as far as `teak`. `open` is how far forward its rooms give on to the deck. */
function storey(work: Work, y: number, walls: Spot[], ring: Spot[], open: number, teak: number) {
  const { k } = work
  const top = y + 2.7
  glass(work, edgeOf(walls, (u) => u < open - MIDSHIPS, true), y, top, 1)
  glass(work, edgeOf(walls, (u) => u >= open - MIDSHIPS, true), y, top, 0.3)
  roof(work, ring, top, 0.6, [1.2, top])
  const planks = aftOf(grown(ring, -0.6), teak)
  shell(k, 'teak', planks, [[0, top + 0.6], [0, top + 0.68]], C.teak)
  k.cap('teak', clockwise(planks), top + 0.68, C.teak)
  guard(work, edgeOf(grown(ring, -0.35), (u) => u < teak - MIDSHIPS), top + 0.6)
}
/** The part of an outline aft of a station, cut straight across there. */
const aftOf = (ring: readonly Spot[], x: number): Spot[] => ring.map(([u, v]): Spot => [Math.min(u, x - MIDSHIPS), v])

function house(work: Work) {
  const { k } = work
  const whole = rich(work)
  const { points } = fineness(work)
  // the pool deck and what it stands on
  const main = along(21, WINDOW, whole ? 20 : 9).map((x): Half => [x, half(x, MAIN) - 0.3])
  for (let i = 0; i + 1 < main.length; i++) {
    const [[a, v], [b, w]] = [main[i], main[i + 1]]
    k.quad('teak', [a - MIDSHIPS, MAIN, v], [b - MIDSHIPS, MAIN, w], [b - MIDSHIPS, MAIN, -w], [a - MIDSHIPS, MAIN, -v], C.teak)
  }
  // the saloon, open to the pool, under a long white brow
  glass(work, deck(39.5, 66, 6, { inset: 1.5, points, round: 5, y: 8 }), MAIN, 9.25, 1, true)
  const brow = deck(33.5, 80, 7.5, { inset: 0.12, points, round: 9, y: UPPER })
  roof(work, brow, 9.25, 0.5, [0.9, 9.25])
  const aft = aftOf(grown(brow, -0.55), 47)
  shell(k, 'teak', aft, [[0, 9.75], [0, UPPER]], C.teak)
  k.cap('teak', clockwise(aft), UPPER, C.teak)
  guard(work, edgeOf(grown(brow, -0.3), (u) => u < -9), 9.76)
  if (whole) stairs(work)
  // the long band of the upper deck, as far as the lounge in her bow
  const band = deck(43, 106, 6.6, { inset: 0.95, points: points + 6, round: 5, y: 11 })
  glass(work, edgeOf(band, (u) => u < -2, true), UPPER - 0.4, BROW, 1)
  const ends = WINDOW + 1.5 - MIDSHIPS
  for (const way of [-1, 1]) glass(work, edgeOf(band, (u, v) => u >= -2 && u < ends && v * way > 0, true), UPPER - 0.4, BROW, 0.34)
  // what joins the band to her side
  const sill = along(46, WINDOW, whole ? 24 : 10)
  for (const way of [-1, 1]) for (let i = 0; i + 1 < sill.length; i++) {
    const at = (x: number, out: number): Point => { const [u, , v] = side(x, sheer(x), way, out); return [u, sheer(x) - 0.01, v] }
    const four = [at(sill[i], -0.3), at(sill[i + 1], -0.3), at(sill[i + 1], -1.5), at(sill[i], -1.5)] as const
    if (way > 0) k.quad('house', four[0], four[1], four[2], four[3], C.house)
    else k.quad('house', four[1], four[0], four[3], four[2], C.house)
  }
  bow(work)
  const cover = deck(34.8, LENGTH + 0.1, 7.9, { inset: -0.1, points: points + 8, round: 8, nose: 0.5, y: 13 })
  roof(work, cover, BROW, 0.7, [1, BROW])
  const planks = aftOf(grown(cover, -0.7), 52)
  shell(k, 'teak', planks, [[0, COVER], [0, THIRD]], C.teak)
  k.cap('teak', clockwise(planks), THIRD, C.teak)
  guard(work, edgeOf(grown(cover, -0.4), (u) => u < -4), COVER)
  guard(work, edgeOf(grown(cover, -0.5), (u) => u > 43), COVER)
  storey(work, COVER, deck(47, 84.2, 5.5, { inset: 1.5, points, round: 5, nose: 4, y: 15 }), deck(40.2, 86.2, 6.7, { inset: 0.4, points, round: 8, nose: 5, y: 16 }), 57, 57)
  pad(work)
  storey(work, 16.7, deck(53, 76.5, 4.3, { inset: 1, points, round: 4.5, nose: 6, y: 18 }), deck(46.5, 79, 5.5, { inset: 0.4, points, round: 7, nose: 7, y: 19 }), 62, 70)
  top(work, whole)
}

/** The lounge in her bow: one window from her side to the brow, round both sides of her stem, two storeys high and lit from end to end. */
function bow(work: Work) {
  const { k } = work
  const whole = rich(work)
  const xs = along(WINDOW, LENGTH, whole ? 26 : 10)
  const [floor, head] = [7.1, BROW - 0.55]
  const rows = whole ? 4 : 2
  for (const way of [-1, 1]) for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < rows; j++) {
    const at = (x: number, r: number) => {
      const low = sheer(x) - 0.04
      const y = low + (head - low) * r / rows
      // the rooms stand upright behind it, however far it leans out
      const [u, , v] = outward(x, 9, way)
      const long = Math.hypot(u, v)
      const spot = side(x, y, way, -0.14)
      return { spot, faces: [u / long, 0, v / long] as Point, metres: [spot[0] + MIDSHIPS + (way + 1) * 50, y - floor] as Spot }
    }
    const [a, b, c, d] = [at(xs[i], j), at(xs[i + 1], j), at(xs[i + 1], j + 1), at(xs[i], j + 1)]
    const four = way > 0 ? [a, b, c, d] : [b, a, d, c]
    k.quad('rooms', four[0].spot, four[1].spot, four[2].spot, four[3].spot, lights(0.9, head - floor), four.map(({ metres }) => metres), four.map(({ faces }) => faces))
  }
  // the white brow over it, a sill under it, and the broad white bar of her stem
  strake(work, 'hull', C.hull, xs, () => head, () => BROW + 0.3, 1, 0.02)
  strake(work, 'hull', C.hull, xs, (x) => sheer(x) - 0.06, (x) => sheer(x) + 0.12, 1, 0.03)
  strake(work, 'hull', C.hull, [LENGTH - 1.1, LENGTH - 0.5, LENGTH], (x) => sheer(x), () => head, whole ? 4 : 2, 0.01)
  if (!whole) return
  for (const x of [93, 97, 101, 105, 108.4]) for (const way of [-1, 1]) for (let j = 0; j < 4; j++) {
    const at = (r: number) => side(x, sheer(x) + (head - sheer(x)) * r / 4, way, -0.1)
    bar(work, at(j), at(j + 1), 0.055, C.dark)
  }
}

/** Somewhere for a helicopter to come down, and the hangar behind it under the bridge, with its door a little way up. */
function pad(work: Work) {
  const { k } = work
  const sides = rich(work) ? 48 : 20
  const ring = (r0: number, r1: number, y: number, finish: string, colour: string) => {
    for (let i = 0; i < sides; i++) {
      const at = (n: number, r: number): Point => [PAD.x - MIDSHIPS + Math.cos(n / sides * Math.PI * 2) * r, y, Math.sin(n / sides * Math.PI * 2) * r]
      k.quad(finish, at(i + 1, r1), at(i, r1), at(i, r0), at(i + 1, r0), colour)
    }
  }
  const u = PAD.x - MIDSHIPS
  ring(0.01, PAD.r, COVER + 0.02, 'house', '#8b8d8f')
  ring(PAD.r - 0.5, PAD.r - 0.25, COVER + 0.035, 'house', '#f4f0e6')
  for (const v of [-1, 1]) k.box('house', [u - 1.4, COVER, v - 0.16], [u + 1.4, COVER + 0.035, v + 0.16], '#f4f0e6')
  k.box('house', [u - 0.16, COVER, -1], [u + 0.16, COVER + 0.035, 1], '#f4f0e6')
  if (rich(work)) for (let i = 0; i < 16; i++) {
    const [a, b] = [u + Math.cos((i + 0.5) * Math.PI / 8) * (PAD.r + 0.1), Math.sin((i + 0.5) * Math.PI / 8) * (PAD.r + 0.1)]
    k.lathe('strip', a, b, [[0.07, COVER], [0.07, COVER + 0.07], [0, COVER + 0.1]], C.strip, 6)
  }
  const front = 84.5 - MIDSHIPS
  k.box('house', [front - 3, COVER, -3.4], [front, COVER + 2.6, 3.4], C.house)
  const door = (y0: number, y1: number, out: number, finish: string, colour: string, metres?: Spot[]) => k.quad(finish, [front + out, y0, 2.9], [front + out, y0, -2.9], [front + out, y1, -2.9], [front + out, y1, 2.9], colour, metres)
  door(COVER + 0.03, COVER + 2.3, 0.02, 'rooms', lights(1, 2.4), [[0, 0], [5.8, 0], [5.8, 2.27], [0, 2.27]])
  for (let i = 0; i < 4; i++) door(COVER + 1.1 + i * 0.3, COVER + 1.37 + i * 0.3, 0.05, 'house', C.shade)
}

/** From the pool deck up to the upper deck on either side: treads of teak between two bands of steel. */
function stairs(work: Work) {
  const { k } = work
  const [n, u0, u1] = [17, 32.6 - MIDSHIPS, 37.9 - MIDSHIPS]
  for (const way of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const [u, y] = [u0 + (u1 - u0) * i / n, MAIN + (UPPER - MAIN) * (i + 1) / (n + 1)]
      k.box('teak', [u, y - 0.05, Math.min(way * 5.15, way * 6.05)], [u + 0.33, y, Math.max(way * 5.15, way * 6.05)], C.teak, '')
    }
    for (const v of [5.1, 6.1]) {
      bar(work, [u0 - 0.1, MAIN + 0.06, way * v], [u1 + 0.2, UPPER - 0.1, way * v], 0.07, C.house, 'house')
      bar(work, [u0, MAIN + 1, way * v], [u1 + 0.2, UPPER + 0.95, way * v])
      bar(work, [u0, MAIN, way * v], [u0, MAIN + 1, way * v])
    }
  }
}

/** A thin sun roof on four raked blades, and above it a mast that leans aft, with domes beside it. She has no funnel, as hydrogen needs none. */
function top(work: Work, whole: boolean) {
  const { k } = work
  const [n, rings] = whole ? [20, 6] : [10, 3]
  const dome = (u: number, v: number, y: number, long: number, wide: number, high: number, sides = n, rows = rings) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
      const at = (a: number, b: number): { spot: Point; faces: Point } => {
        const [t, f] = [a / sides * Math.PI * 2, b / rows * Math.PI / 2]
        const d: Point = [Math.cos(t) * Math.cos(f), Math.sin(f), Math.sin(t) * Math.cos(f)]
        const m: Point = [d[0] / long, d[1] / high, d[2] / wide]
        const size = Math.hypot(...m)
        return { spot: [u + d[0] * long, y + d[1] * high, v + d[2] * wide], faces: [m[0] / size, m[1] / size, m[2] / size] }
      }
      const four = [at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1)]
      k.quad('house', four[0].spot, four[1].spot, four[2].spot, four[3].spot, C.house, undefined, four.map(({ faces }) => faces))
    }
  }
  const canopy = deck(54, 69, 3.9, { points: whole ? 18 : 9, round: 4, nose: 4, y: 20 })
  roof(work, canopy, 22.2, 0.32, [0.7, 22.2])
  /** A flat blade, upright across her: two stations at its foot, how far it leans, and how much of it is left at its head. */
  const blade = (x0: number, x1: number, lean: number, y0: number, y1: number, v: number, thick: number, tip: number) => {
    const [a, b, c, d] = [x0, x1, x0 + (x1 - x0) * tip + lean, x0 + lean].map((x) => x - MIDSHIPS)
    k.quad('house', [a, y0, v + thick], [b, y0, v + thick], [c, y1, v + thick], [d, y1, v + thick], C.house)
    k.quad('house', [b, y0, v - thick], [a, y0, v - thick], [d, y1, v - thick], [c, y1, v - thick], C.house)
    k.quad('house', [b, y0, v + thick], [b, y0, v - thick], [c, y1, v - thick], [c, y1, v + thick], C.house)
    k.quad('house', [a, y0, v - thick], [a, y0, v + thick], [d, y1, v + thick], [d, y1, v - thick], C.house)
  }
  for (const v of [-2.9, 2.9]) for (const x of [57.5, 64.5]) blade(x, x + 1.5, -0.9, TOP - 0.1, 22.25, v, 0.09, 1)
  blade(61, 64.6, -2.2, 22.45, 24.5, 0, 0.28, 0.4)
  k.box('house', [4, 23.72, -1.9], [4.75, 23.88, 1.9], C.house, '')
  for (const v of [-2, 2]) dome(10, v, 22.5, 0.72, 0.72, 1.05)
  if (!whole) return
  dome(1.6, 0, 22.5, 0.5, 0.5, 0.75, 14, 5)
  k.box('house', [5.9, 23.08, -1.1], [6.2, 23.2, 1.1], C.house, '')
  for (const v of [-1.7, -0.9, 0.9, 1.7]) k.lathe('hull', 4.4, v, [[0.02, 23.85], [0.012, 24.5 + Math.abs(v) * 0.1]], C.steel, 4)
}

/** Her foredeck before the pad: a staff without a flag, dark glass let into the roofs, a winch. And her chain, slack, down to the sea floor. */
function foredeck(work: Work) {
  const { k } = work
  const whole = rich(work)
  bar(work, [51, COVER, 0], [51.6, 16, 0], 0.035, C.house, 'house')
  const links = whole ? 14 : 5
  const hawse = side(100.5, 4.5, 1, 0.16)
  for (let i = 0; i < links; i++) {
    const at = (t: number): Point => [hawse[0] + 11 * t, hawse[1] - 5.3 * (1 - (1 - t) ** 1.9), hawse[2] + 0.6 * t]
    bar(work, at(i / links), at((i + 1) / links), 0.05, '#70757a')
  }
  for (const [x, long] of [[99.6, 2], [102.4, 2]]) k.box('hull', [x - MIDSHIPS, COVER, -0.85], [x + long - MIDSHIPS, COVER + 0.07, 0.85], C.dark)
  if (!whole) return
  for (const v of [-5, 5]) for (const x of [59, 63.5, 68]) k.box('hull', [x - MIDSHIPS, 16.68, v - 0.5], [x + 3.6 - MIDSHIPS, 16.77, v + 0.5], C.dark)
  for (const v of [-2.25, 0, 2.25]) k.box('hull', [77.8 - MIDSHIPS, 16.68, v - 0.8], [82.4 - MIDSHIPS, 16.77, v + 0.8], C.dark)
  for (const v of [-0.55, 0.55]) k.lathe('hull', 50, v, [[0.28, COVER], [0.2, COVER + 0.1], [0.2, COVER + 0.5], [0.3, COVER + 0.56], [0, COVER + 0.6]], C.steel, 12)
}

/** Her pool, 14 metres long and drawn in here and there like the waves it feeds, in a rim of pale stone. */
function pool(work: Work) {
  const { k } = work
  const count = rich(work) ? 24 : 9
  const line = (grow: number) => Array.from({ length: count + 1 }, (_, i): Spot => {
    const t = i / count
    const x = 19.1 + 13.9 * t
    return [x + (i === count ? grow : 0) - MIDSHIPS, (2.05 + 0.35 * Math.sin(Math.PI * t) + 0.25 * Math.sin(Math.PI * 3 * t)) * Math.min(1, Math.sqrt(Math.max(0, (33 - x) / 1.9))) + grow]
  })
  const [water, edge, y] = [line(0), line(0.4), MAIN + 0.24]
  for (let i = 0; i < count; i++) {
    k.quad('pool', [water[i][0], y - 0.06, water[i][1]], [water[i + 1][0], y - 0.06, water[i + 1][1]], [water[i + 1][0], y - 0.06, -water[i + 1][1]], [water[i][0], y - 0.06, -water[i][1]], C.pool)
    for (const way of [-1, 1]) {
      const strip = (a: Spot[], ya: number, b: Spot[], yb: number) => {
        const four: Point[] = [[a[i][0], ya, way * a[i][1]], [a[i + 1][0], ya, way * a[i + 1][1]], [b[i + 1][0], yb, way * b[i + 1][1]], [b[i][0], yb, way * b[i][1]]]
        if (way > 0) k.quad('slabs', four[0], four[1], four[2], four[3], C.rim)
        else k.quad('slabs', four[1], four[0], four[3], four[2], C.rim)
      }
      strip(edge, MAIN, edge, y)
      strip(edge, y, water, y)
      strip(water, y, water, y - 0.08)
    }
  }
}

export function yacht(work: Work) {
  work.k.group = 'own yacht'
  hull(work)
  stern(work)
  house(work)
  pool(work)
  foredeck(work)
}

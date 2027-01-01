import type { Point, Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import type { Work } from '../kind'
import { COLOURS as C, deck, flare, halfBeam, LENGTH, MAIN, MIDSHIPS, PLATFORM, raked, rich, sheer, THIRD, TOP, UPPER } from './measures'
import { clockwise, grown, shell, slab, under } from './skin'

/** How finely her curves are drawn: stations along the hull, and points along half a deck. */
const fineness = (work: Work) => (work.whole ? { stations: 72, points: 22 } : rich(work) ? { stations: 48, points: 17 } : { stations: 28, points: 13 })

/** A spot on her side, `out` from it, at her own length and height. */
const side = (x: number, y: number, way: number, out = 0): Point => [raked(x, y) - MIDSHIPS, y, way * (halfBeam(x) * flare(y) + out)]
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

function hull(work: Work) {
  const { k } = work
  const whole = rich(work)
  const { stations } = fineness(work)
  const xs = Array.from({ length: stations + 1 }, (_, i) => LENGTH * (0.5 - 0.5 * Math.cos(Math.PI * i / stations)) * 0.45 + LENGTH * i / stations * 0.55)
  strake(work, 'hull', C.boot, xs, () => -1.2, () => 0.55, 1)
  // the knuckle: a fine hard line, with the topsides above it a little proud
  const knuckle = (x: number) => sheer(x) - 1.5
  strake(work, 'hull', C.hull, xs, () => 0.55, (x) => Math.max(0.7, knuckle(x)), whole ? 5 : 3)
  strake(work, 'hull', C.hull, xs, (x) => Math.max(0.7, knuckle(x)), sheer, whole ? 2 : 1)
  const waist = Array.from({ length: whole ? 25 : 11 }, (_, i) => 34 + 60 * i / (whole ? 24 : 10))
  strake(work, 'hull', C.boot, waist, (x) => knuckle(x) - 0.02, (x) => knuckle(x) + 0.14, 1, 0.03)
  // the top of her side and its inner face, which shows wherever somebody looks down on her or up her steps
  const THICK = 0.34
  for (const way of [-1, 1]) for (let i = 0; i < xs.length - 1; i++) {
    const [x0, x1] = [xs[i], xs[i + 1]]
    if (x0 > 64) continue
    const inner = (x: number, y: number): Point => side(x, y, way, -THICK)
    const [a, b] = [side(x0, sheer(x0), way), side(x1, sheer(x1), way)]
    const [c, d] = [inner(x0, sheer(x0)), inner(x1, sheer(x1))]
    const floor = (x: number) => (x < 4 ? PLATFORM : x > 30 ? MAIN : 0.9)
    const [e, f] = [inner(x0, Math.min(sheer(x0), floor(x0))), inner(x1, Math.min(sheer(x1), floor(x1)))]
    if (way > 0) {
      k.quad('teak', a, b, d, c, C.teak, [[x0, 0], [x1, 0], [x1, THICK], [x0, THICK]])
      k.quad('hull', f, e, c, d, C.hull)
    } else {
      k.quad('teak', b, a, c, d, C.teak, [[x1, 0], [x0, 0], [x0, THICK], [x1, THICK]])
      k.quad('hull', e, f, d, c, C.hull)
    }
  }
  // twelve portholes a side, a little sunk, each with its rim
  for (const way of [-1, 1]) for (let i = 0; i < 12; i++) {
    const x = 34 + i * 4.8
    const round = (w: number, h: number, out: number, n: number): Point[] => Array.from({ length: n }, (_, m) => {
      const a = (m + 0.5) / n * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      return side(x + Math.sign(c) * Math.abs(c) ** 0.55 * w, 3.75 + Math.sign(s) * Math.abs(s) ** 0.55 * h, way, out)
    })
    const n = whole ? 16 : 8
    const [rim, glass] = [round(0.94, 0.49, 0.035, n), round(0.8, 0.35, 0.05, n)]
    const middle = side(x, 3.75, way, 0.05)
    for (let m = 0; m < n; m++) {
      const [a, b] = way > 0 ? [m, (m + 1) % n] : [(m + 1) % n, m]
      k.quad('hull', rim[a], rim[b], glass[b], glass[a], C.steel)
      k.tri('strip', middle, glass[a], glass[b], i % 4 === 2 ? '#2b2e33' : '#b98d5c')
    }
  }
  if (!whole) return
  // two doors in her side for the boats, which show only as joints, and a pocket for the anchor
  const line = (x0: number, x1: number, y0: number, y1: number) => strake(work, 'hull', '#b9b7b1', [x0, (x0 + x1) / 2, x1], () => y0, () => y1, 1, 0.025)
  for (const [x0, x1] of [[24, 31], [64, 73]]) {
    for (const y of [1.15, 2.95]) line(x0, x1, y, y + 0.05)
    for (const x of [x0, x1]) line(x, x + 0.06, 1.15, 3)
  }
  strake(work, 'hull', C.steel, [103, 104.8], () => 6.85, () => 8.25, 1, 0.03)
  strake(work, 'hull', '#23272b', [103.15, 104.65], () => 6.97, () => 8.13, 1, 0.05)
  // the anchor, drawn home in it on the other side and its stock on this
  for (const way of [-1, 1]) bar(work, side(103.9, 7.1, way, 0.12), side(103.9, 7.95, way, 0.1), 0.12, '#70757a')
}

/** The bathing platform and five broad steps up to the pool, each lit from beneath, with water running down the middle. */
function stern(work: Work) {
  const { k } = work
  const whole = rich(work)
  const points = Math.max(10, fineness(work).points - 6)
  // as wide as her stern aft, and drawn in under her side as it goes forward, so that it ends nowhere
  const plat = (wide: number) => deck(-1, 17, wide, 0.3, points, 2.5).map(([u, v]): Spot => [u, v * (1 - 0.2 * smooth(3, 15, u + MIDSHIPS))])
  const base = plat(6.7)
  slab(k, base, -0.6, 1.3, { side: 'hull', colour: C.hull, belowColour: C.boot })
  shell(k, 'hull', grown(base, 0.03), [[0, -0.6], [0, 0.42]], C.boot)
  shell(k, 'strip', grown(base, 0.02), [[0, 1.12], [0, 1.2]], C.strip)
  slab(k, grown(base, 0.1), 1.3, PLATFORM, { side: 'teak', colour: C.teak })
  const RISE = (MAIN - PLATFORM) / 5
  for (let i = 0; i < 5; i++) {
    const [aft, top] = [6 + i * 2.5, PLATFORM + (i + 1) * RISE]
    const width = 6.2 + i * 0.08
    const riser = deck(aft + 0.3, 34, width - 0.2, 0.95, points, 7)
    shell(k, 'house', riser, [[0, top - 1.1], [0, top - 0.1]], C.house)
    shell(k, 'strip', grown(riser, 0.03), [[0, top - 0.44], [0, top - 0.16]], C.strip)
    const tread = deck(aft, 34, width, 0.75, points, 7)
    shell(k, 'teak', tread, [[0, top - 0.14], [0, top]], C.teak)
    k.cap('teak', clockwise(tread), top, C.teak)
    under(k, 'house', tread, top - 0.14, C.shade)
    // low treads to walk up by, on either side of the water
    const edge = (v: number) => -MIDSHIPS + aft + 7 * (1 - Math.sqrt(Math.max(0, 1 - (v / width) ** 2)))
    for (const way of [-1, 1]) {
      const [v0, v1] = [Math.min(way * 2.5, way * 3.9), Math.max(way * 2.5, way * 3.9)]
      const front = edge(3.2)
      for (let n = 0; n < (whole ? 4 : 2); n++) {
        const [part, count] = [(n + 1) / (whole ? 5 : 3), whole ? 4 : 2]
        k.box('teak', [front - (count - n) * 0.3, top - RISE, v0], [front + 0.5, top - RISE + RISE * part, v1], C.teak)
      }
      if (whole) {
        // and a rail of steel beside each
        const [foot, head]: [Point, Point] = [[front - 1.3, top - RISE + 0.9, way * 2.38], [front + 0.3, top + 0.9, way * 2.38]]
        bar(work, foot, head)
        bar(work, [foot[0], foot[1] - 0.9, foot[2]], foot)
        bar(work, [head[0], head[1] - 0.9, head[2]], head)
      }
    }
    // the water: still on each step, and falling over its edge
    const [u0, u1, HALF] = [edge(0) - 0.16, i < 4 ? edge(0) + 2.34 : 19.4 - MIDSHIPS, 1.9]
    k.quad('pool', [u0, top + 0.07, HALF], [u1, top + 0.07, HALF], [u1, top + 0.07, -HALF], [u0, top + 0.07, -HALF], C.pool)
    k.quad('pool', [u0 - 0.2, top - RISE + 0.07, -HALF], [u0 - 0.2, top - RISE + 0.07, HALF], [u0, top + 0.07, HALF], [u0, top + 0.07, -HALF], '#d6ecec', [[0, 0], [3.8, 0], [3.8, 1], [0, 1]])
    for (const way of [-1, 1]) k.box('house', [u0 + 0.1, top - 0.1, way * 2.04 - 0.13], [u1, top + 0.16, way * 2.04 + 0.13], C.rim)
  }
  // over the platform it runs in a gutter to the sea
  k.quad('pool', [-57.2, PLATFORM + 0.03, 1.9], [-49.9, PLATFORM + 0.03, 1.9], [-49.9, PLATFORM + 0.03, -1.9], [-57.2, PLATFORM + 0.03, -1.9], C.pool)
  k.quad('pool', [-57.45, 0, -1.9], [-57.45, 0, 1.9], [-57.2, PLATFORM + 0.03, 1.9], [-57.2, PLATFORM + 0.03, -1.9], '#d6ecec', [[0, 0], [3.8, 0], [3.8, 1.4], [0, 1.4]])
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

/** A band of rooms behind glass. The red of its colour says how brightly they are lit, the green how high they are for 4 metres. */
function glass({ k }: Work, ring: Spot[], y0: number, y1: number, lit: number) {
  const hex = (share: number) => Math.round(Math.min(1, share) * 255).toString(16).padStart(2, '0')
  shell(k, 'rooms', ring, [[0, y0], [0, y1]], `#${hex(lit)}${hex((y1 - y0) / 4)}00`, { floor: y0 })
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

/** One storey of the house on the third level or the fourth: glass set back, roof, teak. */
function storey(work: Work, y: number, aft: number, fore: number, width: number) {
  const { k } = work
  const { points } = fineness(work)
  const top = y + 2.7
  const walls = deck(aft + 7, fore - 1.5, width - 1.3, 1.5, points, 5, y)
  glass(work, edgeOf(walls, (u) => u < aft + 17 - MIDSHIPS, true), y, top, 1)
  glass(work, edgeOf(walls, (u) => u >= aft + 17 - MIDSHIPS, true), y, top, 0.35)
  const ring = deck(aft, fore, width, 0.25, points, 8, top)
  roof(work, ring, top, 0.6, [1.2, top])
  const planks = deck(aft + 0.7, fore - 6, width - 0.8, 1, points, 8, top)
  shell(k, 'teak', planks, [[0, top + 0.6], [0, top + 0.68]], C.teak)
  k.cap('teak', clockwise(planks), top + 0.68, C.teak)
  guard(work, edgeOf(grown(ring, -0.35), (u) => u < fore - 16 - MIDSHIPS), top + 0.6)
}

function house(work: Work) {
  const { k } = work
  const whole = rich(work)
  const { points } = fineness(work)
  // the pool deck and what it stands on
  const main = deck(18.4, 62, 7.4, 0.35, points, 7)
  slab(k, main, MAIN - 0.35, MAIN, { side: 'house', top: 'teak', colour: C.house, topColour: C.teak })
  guard(work, edgeOf(deck(17.2, 62, 6.9, 0.6, points, 7), (u, v) => v < -3.4 && u < -22), MAIN)
  guard(work, edgeOf(deck(17.2, 62, 6.9, 0.6, points, 7), (u, v) => v > 3.4 && u < -22), MAIN)
  // the saloon, open to the pool, under a long white brow
  glass(work, deck(40, 62, 6, 1.6, points, 5), MAIN, 9.5, 1)
  const brow = deck(34, 64, 7, 0.4, points, 9)
  roof(work, brow, 9.25, 0.5, [0.9, 9.25])
  const aft = deck(34.6, 52, 6.6, 0.75, points, 9)
  shell(k, 'teak', aft, [[0, 9.75], [0, UPPER]], C.teak)
  k.cap('teak', clockwise(aft), UPPER, C.teak)
  guard(work, edgeOf(grown(brow, -0.3), (u) => u < -6), 9.76)
  if (whole) stairs(work)
  // the long dark band from the upper deck to the bow, whose last part is the observatory
  const band = deck(44, 109.5, 6.9, 0.45, points + 6, 5, 10)
  glass(work, edgeOf(band, (u) => u < -4, true), UPPER, 12.7, 1)
  const fore = raked(93, 10) - MIDSHIPS
  for (const way of [-1, 1]) glass(work, edgeOf(band, (u, v) => u >= -4 && u < fore && v * way > 0, true), UPPER, 12.7, 0.3)
  glass(work, edgeOf(band, (u) => u >= fore, true), UPPER, 12.7, 1)
  // what joins the band to her side
  const sill = deck(50, 111, 9, 0.02, points + 6, 3, 10)
  shell(k, 'house', sill, [[0, 9.3], [0.02, 9.86]], C.house)
  k.cap('house', clockwise(sill), 9.87, C.house)
  const cover = deck(35, 111.8, 7.6, 0, points + 6, 9, 10.5)
  roof(work, cover, 12.7, 0.7, [1, 12.7])
  const planks = deck(36, 60, 6.6, 0.9, points, 8, 12.7)
  shell(k, 'teak', planks, [[0, 13.4], [0, THIRD]], C.teak)
  k.cap('teak', clockwise(planks), THIRD, C.teak)
  guard(work, edgeOf(grown(cover, -0.4), (u) => u < -8), 13.4)
  guard(work, edgeOf(grown(cover, -0.5), (u) => u > 27), 13.4)
  storey(work, 13.4, 41, 82, 6.2)
  storey(work, 16.7, 50, 74, 4.8)
  // a low raked screen before the third level, where its house meets the long roof
  shell(k, 'house', deck(70, 92, 4.6, 1.8, points, 6, 13), [[0, 13.35], [-0.5, 13.75], [-1.3, 13.95]], C.house, { soft: true })
  k.cap('house', clockwise(grown(deck(70, 92, 4.6, 1.8, points, 6, 13), -1.3)), 13.95, C.house)
  top(work, whole)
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

/** A white dome, a low mast with one arm, and two small domes. She has no funnel, as hydrogen needs none. */
function top({ k }: Work, whole: boolean) {
  const [n, rings] = whole ? [28, 7] : [14, 4]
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
  dome(63 - MIDSHIPS, 0, TOP - 0.1, 5, 2.6, 1.5)
  k.lathe('house', 62 - MIDSHIPS, 0, [[0.42, TOP + 0.6], [0.34, TOP + 2.2], [0.16, 24.1], [0.1, 24.55], [0, 24.6]], C.house, whole ? 12 : 6)
  k.box('house', [5.6, 23.56, -2], [6.4, 23.78, 2], C.house, '')
  for (const v of [-2.9, 2.9]) {
    k.lathe('house', 60 - MIDSHIPS + Math.abs(v) * 0.4, v * 0.62 + Math.sign(v) * 1.4, [[0.3, TOP - 0.1], [0.3, TOP + 0.3]], C.house, whole ? 14 : 8)
    dome(60 - MIDSHIPS + Math.abs(v) * 0.4, v * 0.62 + Math.sign(v) * 1.4, TOP + 0.3, 0.62, 0.62, 0.85, whole ? 14 : 8, whole ? 5 : 3)
  }
  if (!whole) return
  k.box('house', [5.75, 22.5, -1], [6.1, 22.62, 1], C.house, '')
  for (const v of [-1.8, -0.9, 0.9, 1.8]) k.lathe('hull', 6, v, [[0.02, 23.7], [0.012, 24.5 + Math.abs(v) * 0.1]], C.steel, 4)
}

/** Her foredeck: a staff without a flag, low skylights, a winch. And her chain, slack, down to the sea floor. */
function foredeck(work: Work) {
  const { k } = work
  const whole = rich(work)
  bar(work, [45.3, 13.4, 0], [45.9, 16, 0], 0.035, C.house, 'house')
  const links = whole ? 14 : 5
  const hawse = side(103.9, 7.1, 1, 0.16)
  for (let i = 0; i < links; i++) {
    const at = (t: number): Point => [hawse[0] + 11 * t, hawse[1] - 7.9 * (1 - (1 - t) ** 1.9), hawse[2] + 0.6 * t]
    bar(work, at(i / links), at((i + 1) / links), 0.05, '#70757a')
  }
  if (!whole) return
  // teak round the cushions, and a walk between the skylights to the bow
  const planks = clockwise(deck(78, 98, 4, 2.2, 14, 4))
  shell(k, 'teak', planks, [[0, 13.38], [0, 13.43]], C.teak)
  k.cap('teak', planks, 13.43, C.teak)
  for (const u of [43, 45.6]) k.box('hull', [u, 13.4, -1.1], [u + 2, 13.52, 1.1], C.dark)
}

/** Her pool, 13 metres by 4, in a frame of pale stone. */
function pool({ k }: Work) {
  const [u0, u1] = [19.4 - MIDSHIPS, 32.6 - MIDSHIPS]
  const y = MAIN + 0.24
  for (const way of [-1, 1]) k.box('slabs', [u0 - 0.3, MAIN, way > 0 ? 1.9 : -2.35], [u1 + 0.4, y, way > 0 ? 2.35 : -1.9], C.rim)
  k.box('slabs', [u1, MAIN, -1.9], [u1 + 0.4, y, 1.9], C.rim)
  // at its near end it runs over a low sill on to the steps
  k.box('slabs', [u0 - 0.34, MAIN, -1.9], [u0 - 0.02, y - 0.06, 1.9], C.rim)
  k.quad('pool', [u0, y - 0.08, 1.9], [u1, y - 0.08, 1.9], [u1, y - 0.08, -1.9], [u0, y - 0.08, -1.9], C.pool)
}

export function yacht(work: Work) {
  work.k.group = 'own yacht'
  hull(work)
  stern(work)
  house(work)
  pool(work)
  foredeck(work)
}

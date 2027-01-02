import { Matrix4, Vector3 } from 'three'
import type { Work } from '../kind'
import { figure, HAIRS, type Looks, type Pose, SKINS } from './Figure'
import { HEADING, towards } from './measures'
import { type At, Solid } from '../../kit/building/Solid'
import { smooth } from '../../kit/noise'

// Our own yacht, from the one on the board: a wooden motor yacht of the 1960s, 25 m long, with lunch laid on her after deck for twelve.
// x runs from her stern to her bow, z to starboard, y up from the water.

const LONG = 25
const [MAHOGANY, DEEP, CREAM, TEAK, RED, BRASS] = ['#7b3b21', '#5e2b16', '#ddd2b9', '#b98d5f', '#6e2f27', '#a8854a']
const [LINEN, PLUM, SAGE, CLAY, SEA] = ['#d8cfbb', '#7b4a68', '#7d9078', '#c0674a', '#3f7396']
const AFTER = 1.75

const sheer = (t: number) => 1.85 + 0.15 * (1 - t) + 1.15 * smooth(0.3, 1, t)
const half = (t: number, h: number) => 2.8 * (0.82 + 0.18 * smooth(0, 0.35, t)) * Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.55) ** (2 + 0.6 * h)) * (0.8 + 0.2 * Math.max(0, h))
const along = (t: number, h: number) => LONG * t - 2.6 * (1 - Math.max(0, h)) * smooth(0.65, 1, t) + 0.5 * h * (1 - smooth(0, 0.08, t))
const deckAt = (t: number) => sheer(t) - 0.25 + 0.1 * smooth(0.3, 0.6, t)
/** A spot on her side, `way` being 1 to starboard. */
const side = (t: number, y: number, way: number, inner = 0): At => {
  const h = y / sheer(t)
  return [along(t, h), y, way * Math.max(0, half(t, h) - inner)]
}
const shareAt = (x: number, y: number) => {
  let [a, b] = [0, 1]
  for (let i = 0; i < 20; i++) {
    const m = (a + b) / 2
    if (side(m, y, 1)[0] < x) a = m
    else b = m
  }
  return (a + b) / 2
}

type Plan = readonly (readonly [x: number, z: number])[]
/** A cabin with a rounded nose, clockwise as seen from above. */
const plan = (aft: number, fore: number, wide: number, nose: number, n = 6): Plan => [
  [aft, -wide], ...Array.from({ length: n * 2 + 1 }, (_, i): [number, number] => {
    const a = (i / n - 1) * Math.PI / 2
    return [fore - nose + nose * Math.cos(a) ** 0.8, wide * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.75]
  }), [aft, wide],
]

function hull(s: Solid, fine: boolean) {
  const long = fine ? 46 : 16
  const lines = Array.from({ length: long + 1 }, (_, i) => 1 - (1 - i / long) ** 1.25)
  const bands: [(t: number) => number, (t: number) => number, number, string, string][] = [
    [() => -0.8, () => 0.12, 1, RED, 'enamel'], [() => 0.12, () => 0.3, 1, CREAM, 'enamel'], [() => 0.3, (t) => sheer(t) - 0.28, fine ? 5 : 2, MAHOGANY, 'varnish'], [(t) => sheer(t) - 0.28, sheer, 1, CREAM, 'enamel'],
  ]
  for (const way of [1, -1]) {
    const flip = way < 0
    for (const [low, high, rows, colour, finish] of bands) s.skin(finish, long, rows, (t, k) => side(t, low(t) + (high(t) - low(t)) * k, way), colour, { flip, lines, metres: (t, k) => [t * LONG, low(t) + (high(t) - low(t)) * k] })
    s.skin('teak', long, 1, (t, k) => { const [x, y, z] = side(t, sheer(t), way, -0.03 + 0.17 * k); return [x, y + 0.02, z] }, DEEP, { flip, lines, metres: (t, k) => [t * LONG, k * 0.08] })
    s.skin('enamel', long, 1, (t, k) => { const [x, , z] = side(t, sheer(t), way, 0.14); return [x, sheer(t) + 0.02 - k * 0.3, z] }, CREAM, { flip, lines })
    if (fine) {
      s.pipe('varnish', Array.from({ length: 21 }, (_, i) => side(0.005 + i / 20 * 0.985, sheer(0.005 + i / 20 * 0.985) - 0.3, way, -0.02)), 0.045, DEEP, 5)
      for (let i = 0; i < 8; i++) porthole(s, 5.6 + i * 1.75, 1.17, way)
    }
  }
  // her stern, which leans out to the top
  const rows = [-0.8, 0.12, 0.3, sheer(0) - 0.28, sheer(0) + 0.02]
  rows.slice(1).forEach((y1, i) => s.face(bands[i][4], [side(0, rows[i], -1), side(0, rows[i], 1), side(0, y1, 1), side(0, y1, -1)], bands[i][3]))
  // the deck, planked along
  s.skin('teak', fine ? 30 : 12, 1, (t, k) => { const [x, , z] = side(t, sheer(t), 1, 0.13); return [x, deckAt(t), z * (1 - 2 * k)] }, TEAK, { metres: (t, k) => { const [x, , z] = side(t, sheer(t), 1, 0.13); return [x, z * (1 - 2 * k) + 5] } })
}

function porthole(s: Solid, x: number, y: number, way: number) {
  for (const [r, out, colour, finish] of [[0.2, 0.02, BRASS, 'enamel'], [0.145, 0.035, '#14181b', 'cabin']] as const) {
    s.face(finish, Array.from({ length: 12 }, (_, i): At => {
      const a = i / 12 * Math.PI * 2 * way
      const [p, q] = [x + Math.cos(a) * r, y + Math.sin(a) * r]
      const [, , z] = side(shareAt(p, q), q, way)
      return [p, q, z + way * out]
    }), colour)
  }
}

/** A cabin: a varnished foot, a run of windows in their frames, and a beam over them. */
function house(s: Solid, line: Plan, [y0, y1, y2, y3]: readonly [number, number, number, number], every: number, fine: boolean) {
  s.prism('varnish', line, y0, y1, MAHOGANY, { top: null })
  s.prism('cabin', line.map(([x, z]) => [x - Math.sign(x - 12) * 0.03, z * 0.985] as const), y1, y2, '#30343a', { top: null })
  s.prism('varnish', line, y2, y3, MAHOGANY, { top: null })
  if (fine) s.prism('varnish', line.map(([x, z]) => [x, z * 1.015] as const), y1 - 0.05, y1 + 0.02, DEEP)
  const post = (x: number, z: number, wide = 0.07) => s.box('varnish', [x - wide, y1, z - 0.045], [x + wide, y2, z + 0.045], MAHOGANY)
  const [aft, last] = [line[0], line[1]]
  const wide = Math.abs(aft[1])
  for (let x = aft[0] + 0.07; x < last[0] + 0.1; x += every) for (const z of [-wide, wide]) post(x, z * 0.995)
  line.forEach(([x, z], i) => { if (i > 1 && i < line.length - 2 && (fine || i % 3 === 0)) post(x - 0.03, z * 0.99, 0.05) })
  for (const z of [-wide * 0.42, wide * 0.42]) post(aft[0], z, 0.05) // the doors to the deck
}

/** A rail on thin posts. */
function rail(s: Solid, line: readonly At[], high: number, fine: boolean, wood = true) {
  s.pipe(wood ? 'varnish' : 'enamel', line.map(([x, y, z]): At => [x, y + high, z]), wood ? 0.035 : 0.022, wood ? MAHOGANY : '#d8d5cc', fine ? 5 : 3)
  if (!fine) return
  s.pipe('enamel', line.map(([x, y, z]): At => [x, y + high * 0.52, z]), 0.014, '#d8d5cc', 3)
  for (const [x, y, z] of line) s.pipe('enamel', [[x, y, z], [x, y + high, z]], 0.02, '#e0ddd4', 4)
}

function upper(s: Solid, fine: boolean) {
  const roof = AFTER + 1.98
  house(s, plan(7.4, 18.6, 2, 2.6), [AFTER - 0.2, AFTER + 0.92, AFTER + 1.72, AFTER + 1.86], 1.4, fine)
  s.prism('enamel', plan(4.9, 18.95, 2.26, 2.75), AFTER + 1.84, roof, CREAM, { under: true })
  if (fine) s.prism('varnish', plan(4.86, 19, 2.29, 2.78), AFTER + 1.88, AFTER + 1.93, DEEP, { top: null })
  for (const z of [-2.05, 2.05]) s.pipe('varnish', [[5.1, AFTER, z], [5.1, AFTER + 1.86, z]], 0.05, MAHOGANY, 6)
  // the wheelhouse, and the open bridge behind it under canvas
  house(s, plan(12.5, 16.2, 1.55, 1.5, 4), [roof, roof + 0.74, roof + 1.4, roof + 1.52], 1.15, fine)
  s.prism('enamel', plan(12.2, 16.65, 1.82, 1.65, 4), roof + 1.5, roof + 1.64, CREAM, { under: true })
  const sky = roof + 2.08
  s.skin('linen', fine ? 8 : 2, fine ? 8 : 2, (a, b) => [7.5 + a * 4.7, sky + 0.16 * Math.sin(b * Math.PI) - 0.07 * Math.sin(a * Math.PI) ** 2, -1.78 + b * 3.56], LINEN, { flip: true })
  for (const z of [-1.78, 1.78]) s.face('linen', [[7.5, sky - 0.2, z], [12.2, sky - 0.2, z], [12.2, sky, z], [7.5, sky, z]], LINEN)
  for (const x of [7.5, 12.2]) s.face('linen', [[x, sky - 0.2, -1.78], [x, sky - 0.2, 1.78], [x, sky, 1.78], [x, sky, -1.78]], LINEN)
  for (const z of [-1.72, 1.72]) for (const x of [7.6, 9.9, 12.1]) s.pipe('enamel', [[x, roof, z], [x, sky, z]], 0.028, '#d8d5cc', fine ? 6 : 3)
  rail(s, [[12.2, roof, -2.05], [9.9, roof, -2.1], [7.6, roof, -2.1], [5.3, roof, -2.08], [5.1, roof, 0], [5.3, roof, 2.08], [7.6, roof, 2.1], [9.9, roof, 2.1], [12.2, roof, 2.05]], 0.78, fine)
  s.box('varnish', [8.06, roof, -1.55], [9.06, roof + 0.3, 1.55], MAHOGANY)
  cushion(s, [8.06, roof + 0.3, -1.55], [9.1, roof + 0.45, 1.55], fine, '#7d97a5')
  cushion(s, [8.06, roof + 0.44, -1.5], [8.24, roof + 0.8, 1.5], fine, '#7d97a5')
  s.box('varnish', [7.96, roof, -1.58], [8.06, roof + 0.78, 1.58], MAHOGANY)
  s.box('varnish', [11.3, roof, 0.2], [11.9, roof + 0.95, 1.2], MAHOGANY)
  if (fine) { // the second wheel, a life ring, and a lamp that searches
    s.pipe('varnish', Array.from({ length: 13 }, (_, i): At => [11.2, roof + 1 + Math.sin(i / 12 * 6.283) * 0.24, 0.7 + Math.cos(i / 12 * 6.283) * 0.24]), 0.022, DEEP, 4)
    s.pipe('enamel', Array.from({ length: 15 }, (_, i): At => [7.2, roof + 0.44 + Math.sin(i / 14 * 6.283) * 0.27, -2.18 + 0 * i]).map(([x, y, z], i): At => [x + Math.cos(i / 14 * 6.283) * 0.27, y, z]), 0.07, '#e0dccf', 6)
    s.lathe('enamel', [15.6, 0], [[0.05, roof + 1.64], [0.05, roof + 1.85], [0.16, roof + 1.88], [0.16, roof + 2.1], [0, roof + 2.14]], BRASS, 10)
  }
  // a ladder up to the bridge
  for (const z of [1.15, 1.6]) s.pipe('varnish', [[6.2, AFTER, z], [5.3, roof + 0.7, z]], 0.03, MAHOGANY, 4)
  for (let i = 1; i < 7; i++) s.box('teak', [6.2 - i * 0.135 - 0.1, AFTER + i * 0.3, 1.15], [6.2 - i * 0.135 + 0.08, AFTER + i * 0.3 + 0.035, 1.6], TEAK)
  mast(s, roof, fine)
}

function cushion(s: Solid, [x0, y0, z0]: At, [x1, y1, z1]: At, fine: boolean, colour = LINEN) {
  if (!fine) return s.box('linen', [x0, y0, z0], [x1, y1, z1], colour)
  const b = 0.07
  const ring = (x: number, z: number): (readonly [number, number])[] => [[x0 + x, z0 + z], [x0 + z, z0 + x], [x0 + z, z1 - x], [x0 + x, z1 - z], [x1 - x, z1 - z], [x1 - z, z1 - x], [x1 - z, z0 + x], [x1 - x, z0 + z]]
  const line = ring(b, 0).reverse()
  s.prism('linen', line, y0, y1 - b, colour, { top: null })
  const top = ring(b * 1.6, b * 0.8).reverse()
  line.forEach(([x, z], i) => {
    const j = (i + 1) % line.length
    s.face('linen', [[line[j][0], y1 - b, line[j][1]], [x, y1 - b, z], [top[i][0], y1, top[i][1]], [top[j][0], y1, top[j][1]]], colour)
  })
  s.face('linen', top.map(([x, z]): At => [x, y1, z]).reverse(), colour)
}

/** Her mast, and small plain flags from her bow over it to her stern. */
function mast(s: Solid, roof: number, fine: boolean) {
  const head: At = [12.75, AFTER + 7.3, 0]
  s.pipe('varnish', [[13.3, roof + 1.6, 0], head], [0.1, 0.05], MAHOGANY, fine ? 8 : 4)
  s.pipe('varnish', [[12.98, AFTER + 5.7, -0.95], [12.98, AFTER + 5.7, 0.95]], 0.04, MAHOGANY, 4)
  s.ball('enamel', [12.74, AFTER + 7.38, 0], [0.1, 0.1, 0.1], BRASS, 6)
  s.pipe('varnish', [[0.55, AFTER + 0.2, 0], [0.15, 4.3, 0]], 0.035, MAHOGANY, 5)
  s.pipe('varnish', [[24.1, 2.8, 0], [24.45, 4.3, 0]], 0.03, MAHOGANY, 5)
  const colours = [LINEN, CLAY, SEA, '#e0b04a', LINEN, SAGE, PLUM]
  for (const [end, count] of [[[24.45, 4.25, 0], 15], [[0.15, 4.2, 0], 16]] as [At, number][]) {
    const line = (t: number): At => [head[0] + (end[0] - head[0]) * t, head[1] - 0.05 + (end[1] - head[1]) * t - 0.55 * Math.sin(Math.PI * t), 0]
    s.pipe('enamel', Array.from({ length: fine ? 11 : 5 }, (_, i) => line(i / (fine ? 10 : 4))), 0.014, '#cfcabd', 3)
    for (let i = 1; i < count; i += fine ? 1 : 2) {
      const [[x, y], [p, q]] = [line((i - 0.3) / count), line((i + 0.3) / count)]
      const sway = (((i * 7) % 5) - 2) * 0.05
      s.face('linen', [[x, y, 0], [p, q, 0], [(x + p) / 2 + sway * 0.5, Math.min(y, q) - 0.52, sway * 2]], colours[i % colours.length])
    }
  }
}

/** The long table on the after deck, with benches, a white cloth, and lunch. */
function table(s: Solid, fine: boolean) {
  const [x0, x1, wide, top] = [1.45, 5.65, 0.55, AFTER + 0.76]
  for (const way of [1, -1]) {
    s.box('varnish', [x0, AFTER, way * 1.3 - 0.2], [x1, AFTER + 0.4, way * 1.3 + 0.2], MAHOGANY)
    cushion(s, [x0, AFTER + 0.4, way * 1.3 - 0.22], [x1, AFTER + 0.49, way * 1.3 + 0.22], false)
  }
  for (const x of [x0 + 0.7, x1 - 0.7]) s.box('varnish', [x - 0.12, AFTER, -0.3], [x + 0.12, top - 0.04, 0.3], MAHOGANY)
  s.box('linen', [x0, top - 0.04, -wide], [x1, top, wide], '#e6e0d2')
  const n = fine ? 26 : 4
  for (const way of [1, -1]) s.skin('linen', n, 1, (a, b) => [x0 + (x1 - x0) * a, top - 0.3 * b, way * (wide + 0.004 + b * (0.02 + 0.025 * Math.sin(a * 62)))], '#dfd8c8', { flip: way > 0 })
  for (const [x, way] of [[x0, -1], [x1, 1]]) s.skin('linen', 6, 1, (a, b) => [x + way * b * 0.02, top - 0.3 * b, -wide + 2 * wide * a], '#dfd8c8', { flip: way < 0 })
  const sides = fine ? 10 : 5
  for (let i = 0; i < 4; i++) for (const way of [1, -1]) {
    const [x, z] = [x0 + 0.45 + i * 1.08, way * 0.33]
    s.lathe('enamel', [x, z], [[0.08, top], [0.135, top + 0.018], [0.13, top + 0.022], [0, top + 0.012]], '#dfe6ea', sides)
    if (!fine) continue
    s.lathe('linen', [x, z], [[0.075, top + 0.015], [0.05, top + 0.05], [0, top + 0.06]], ['#b3472f', '#7f9a45', '#d9a441'][(i + (way > 0 ? 1 : 0)) % 3], 7)
    s.lathe('enamel', [x + 0.2, way * 0.24], [[0.032, top], [0.008, top + 0.01], [0.008, top + 0.08], [0.034, top + 0.11], [0.036, top + 0.19], [0.026, top + 0.18], [0, top + 0.13]], i % 2 ? '#e7cf8a' : '#d8e2e4', 7)
  }
  const bottle = (x: number, z: number, colour: string) => s.lathe('enamel', [x, z], [[0.042, top], [0.042, top + 0.19], [0.016, top + 0.26], [0.016, top + 0.33], [0, top + 0.33]], colour, fine ? 9 : 5)
  for (const [x, z, colour] of [[2.3, 0.02, '#2f4f2c'], [3.5, -0.06, '#c9b36a'], [4.1, 0.06, '#2f4f2c'], [5.1, 0, '#9fc0c6']] as const) bottle(x, z, colour)
  // bread, lemons, a bowl of something green
  for (const [x, colour, fill] of [[2.85, '#a9793f', '#cf9a55'], [3.85, '#e8e2d2', '#edc531'], [4.7, '#5f86a0', '#6f8f3c']] as const) {
    s.lathe('linen', [x, 0], [[0.09, top], [0.17, top + 0.07], [0.15, top + 0.07], [0, top + 0.04]], colour, sides)
    for (let i = 0; i < (fine ? 5 : 2); i++) s.ball('linen', [x + Math.sin(i * 1.3) * 0.075 * Math.min(1, i), top + 0.085 + (i ? 0 : 0.045), Math.cos(i * 1.3) * 0.075 * Math.min(1, i)], fill === '#cf9a55' ? [0.1, 0.045, 0.05] : [0.052, 0.045, 0.045], fill, 6)
  }
}

/** The rails, the cushions in the bow, the ladder over her side, the anchor and its chain. */
function fittings(s: Solid, fine: boolean) {
  const edge = (from: number, to: number, n: number, way: number) => Array.from({ length: n + 1 }, (_, i): At => { const t = from + (to - from) * i / n; const [x, , z] = side(t, sheer(t), way, 0.07); return [x, sheer(t), z] })
  for (const way of [1, -1]) {
    const gate = way < 0 ? 0.235 : 0.29
    rail(s, edge(0.012, gate, 5, way), 0.55, fine)
    rail(s, edge(0.7, 0.985, 7, way), 0.58, fine, false)
  }
  cushion(s, [19.3, deckAt(0.8), -1.05], [21.4, deckAt(0.8) + 0.16, -0.06], fine)
  cushion(s, [19.3, deckAt(0.8), 0.06], [21.4, deckAt(0.8) + 0.16, 1.05], fine)
  // the ladder from the water, on the side that is seen
  const [lx, lz] = [6.85, -(half(0.27, 1) + 0.16)]
  for (const x of [lx - 0.24, lx + 0.24]) s.pipe('enamel', [[x, -0.5, lz], [x, sheer(0.27) + 0.72, lz], [x, sheer(0.27) + 0.78, lz + 0.26]], 0.028, '#e2dfd6', 5)
  for (let i = 0; i < 6; i++) s.box('teak', [lx - 0.24, 0.02 + i * 0.32, lz - 0.05], [lx + 0.24, 0.06 + i * 0.32, lz + 0.06], TEAK)
  if (!fine) return
  // towels over the rail, fenders, cleats and a coil of rope
  for (const [t, colour] of [[0.075, CLAY], [0.12, LINEN], [0.19, SEA]] as const) {
    const [x, , z] = side(t, sheer(t), -1, 0.07)
    const y = sheer(t) + 0.58
    for (const d of [-0.045, 0.045]) s.skin('linen', 3, 2, (a, b) => [x - 0.3 + a * 0.6, y - b * 0.48, z + d * (0.4 + b) + 0.012 * Math.sin(a * 9)], colour)
  }
  for (const t of [0.1, 0.24, 0.46]) for (const way of [1]) {
    const [x, , z] = side(t, 1, way, -0.15)
    s.lathe('enamel', [x, z], [[0, 0.5], [0.1, 0.58], [0.12, 0.8], [0.12, 1.1], [0.06, 1.25], [0.02, 1.3], [0.02, 1.9]], '#e6e0d0', 8)
  }
  for (const [x, z] of [[22.6, 0.55], [22.6, -0.55], [0.5, 1.7], [0.5, -1.7]]) s.lathe('enamel', [x, z], [[0.05, deckAt(x / LONG) - 0.1], [0.05, deckAt(x / LONG) + 0.22], [0.09, deckAt(x / LONG) + 0.24], [0, deckAt(x / LONG) + 0.27]], BRASS, 7)
  s.pipe('linen', Array.from({ length: 40 }, (_, i): At => [22 + Math.cos(i * 0.6) * (0.14 + i * 0.006), deckAt(0.88) + 0.04, Math.sin(i * 0.6) * (0.14 + i * 0.006)]), 0.022, '#d9cba8', 4)
  s.pipe('enamel', [[24.3, 2.55, 0], [25.4, 1.2, 0.05], [26.8, -0.3, 0.1]], 0.025, '#8e8c86', 4)
}

/** The boat that somebody has just come over in, at her stern. */
function tender(s: Solid, fine: boolean) {
  const [x0, z0] = [-3.5, 0.5]
  const w = (t: number, h: number) => 0.78 * (1 - Math.max(0, (t - 0.45) / 0.55) ** 2.4) * (0.75 + 0.25 * h)
  for (const way of [1, -1]) {
    s.skin('enamel', fine ? 12 : 6, 2, (t, k) => [x0 + 3.1 * t, -0.2 + 0.72 * k, z0 + way * w(t, k)], CREAM, { flip: way < 0 })
    s.skin('enamel', fine ? 12 : 6, 1, (t, k) => [x0 + 3.1 * t, 0.52 - 0.34 * k, z0 + way * Math.max(0, w(t, 1) - 0.06)], '#d9d0ba', { flip: way > 0 })
    s.pipe('varnish', Array.from({ length: 9 }, (_, i): At => [x0 + 3.1 * i / 8, 0.53, z0 + way * w(i / 8, 1)]), 0.035, MAHOGANY, 4)
  }
  s.face('varnish', [[x0, -0.2, z0 - w(0, 0)], [x0, -0.2, z0 + w(0, 0)], [x0, 0.56, z0 + w(0, 1)], [x0, 0.56, z0 - w(0, 1)]], MAHOGANY)
  s.skin('teak', 6, 1, (t, k) => [x0 + 3 * t, 0.16, z0 + w(t, 0.4) * (1 - 2 * k)], TEAK)
  for (const x of [0.7, 1.7]) s.box('varnish', [x0 + x - 0.13, 0.36, z0 - 0.7], [x0 + x + 0.13, 0.4, z0 + 0.7], MAHOGANY)
  // a low step across her stern
  s.box('teak', [-0.62, 0.42, -1.7], [0.12, 0.5, 1.7], TEAK)
}

type Guest = { at: At; /** 0 looks to starboard, 90 to the bow. */ faces: number; pose: Pose; looks: Looks }
const bench = (i: number, way: number, pose: Pose, looks: Looks): Guest => ({ at: [2.1 + i * 1.4, AFTER, way * 1.3], faces: way > 0 ? 180 : 0, pose, looks })
/** Twelve friends: six at the table, two on the bridge, two in the sun, one out of the water and one just coming aboard. */
export const FRIENDS: readonly Guest[] = [
  bench(0, 1, 'lean', { skin: SKINS[0], hair: HAIRS[2], top: CLAY, legs: LINEN, tress: true, dress: true }),
  bench(1.02, 1, 'toast', { skin: SKINS[1], hair: HAIRS[0], top: '#e9e4d8', legs: SEA, glass: true }),
  bench(2, 1, 'back', { skin: SKINS[4], hair: HAIRS[1], top: SEA, legs: '#c9b991' }),
  bench(0.1, -1, 'back', { skin: SKINS[2], hair: HAIRS[0], top: '#e0b04a', legs: LINEN, tress: true, dress: true }),
  bench(1.05, -1, 'lean', { skin: SKINS[3], hair: HAIRS[3], top: '#dfe5e6', legs: '#7d8c95', hat: '#d9c08a' }),
  bench(2.05, -1, 'toast', { skin: SKINS[0], hair: HAIRS[4], top: SAGE, legs: LINEN, glass: true }),
  { at: [8.75, 3.69, -0.75], faces: 62, pose: 'back', looks: { skin: SKINS[1], hair: HAIRS[1], top: PLUM, legs: LINEN, dress: true, tress: true, hat: '#e6d6ab' } },
  { at: [10.6, 3.73, 0.55], faces: 150, pose: 'wave', looks: { skin: SKINS[0], hair: HAIRS[0], top: '#eee8da', legs: SEA } },
  { at: [20.5, 2.74, -0.55], faces: 75, pose: 'sun', looks: { skin: SKINS[4], hair: HAIRS[2], top: CLAY, legs: '#c8452f', swim: true, tress: true } },
  { at: [20.6, 2.74, 0.55], faces: 98, pose: 'sun', looks: { skin: SKINS[2], hair: HAIRS[0], top: SEA, legs: '#2b5f86', swim: true } },
  { at: [6.85, 0.56, -3.02], faces: 0, pose: 'climb', looks: { skin: SKINS[3], hair: '#2c2019', top: SEA, legs: '#1f6f6a', swim: true, tress: true } },
  { at: [-0.5, 0.5, 0.3], faces: 84, pose: 'board', looks: { skin: SKINS[1], hair: HAIRS[1], top: '#e9dfc8', legs: '#5d7f9c', hat: '#dcc692' } },
]

const [fwd, starboard] = [towards(HEADING), towards(HEADING + 90)]
/** From her own axes to those of the place. Her middle lies at nought. */
export const AFLOAT = new Matrix4().makeBasis(new Vector3(fwd[0], 0, fwd[1]), new Vector3(0, 1, 0), new Vector3(starboard[0], 0, starboard[1])).multiply(new Matrix4().makeTranslation(-LONG / 2, 0, 0))

export function yacht({ to, detail, whole }: Work) {
  const fine = detail.mouldings
  const s = new Solid(fine ? 7 : 4)
  s.place = AFLOAT
  hull(s, fine)
  upper(s, fine)
  table(s, fine)
  fittings(s, fine)
  tender(s, fine)
  s.raise(to, 'own yacht')
  const sides = whole ? 10 : detail.shadows ? 7 : 6
  FRIENDS.forEach(({ at, faces, pose, looks }, i) => {
    const spot = new Vector3(...at).applyMatrix4(AFLOAT)
    const a = faces * Math.PI / 180
    const way = new Vector3(Math.sin(a), 0, Math.cos(a)).transformDirection(AFLOAT)
    to.crowd(to.shape(`friend ${i}`, () => figure(pose, { ...looks, sides })), [{ at: [spot.x, spot.y, spot.z], turn: Math.atan2(way.x, way.z), size: looks.tress ? 0.95 : 1 }], { name: 'own friends', frame: 'building', finish: 'skin', casts: true, receives: true })
  })
}

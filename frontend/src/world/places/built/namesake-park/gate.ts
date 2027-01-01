import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { rect } from '../curves'
import type { Work } from '../kind'
import { EAST, GATE, INK, KERB, NORTH, RAILS, SOUTH, WEST } from './measures'
import { ball, here, limb, many, mixed, type Put, placed, tube } from './parts'

const IRON = INK.iron
const around = ([u, v]: Spot, half: number) => rect(u - half, v - half, u + half, v + half)

/** A pier of dressed sandstone: a foot, a shaft with a sunk panel on every side, a neck, a cap that sheds the rain, and a turned ball. */
function pier(k: Kit, at: Spot, y: number, high: number, side: number, whole: boolean) {
  const half = side / 2
  const s = side / 1.3
  const ring = around(at, half)
  const neck = y + high - 0.95 * s
  const foot = y + 0.78 * s
  k.sweep('ashlar', ring, [[0.15 * s, y - 0.5], [0.15 * s, y + 0.5 * s], [0.11 * s, y + 0.58 * s], [0.11 * s, y + 0.66 * s], [0.02, foot]], INK.blond)
  k.sweep('ashlar', ring, [[0, foot], [0, neck]], INK.red)
  if (whole) ring.forEach(([u, v], i) => { // the raised edge of a sunk panel
    const [p, q] = ring[(i + 1) % 4]
    const [du, dv] = [(p - u) / side, (q - v) / side]
    const on = (along: number, h: number, out: number): Point => [u + du * along + dv * out, h, v + dv * along - du * out]
    const bar = (a0: number, a1: number, h0: number, h1: number) => {
      const D = 0.045
      k.quad('ashlar', on(a1, h0, D), on(a0, h0, D), on(a0, h1, D), on(a1, h1, D), INK.red)
      k.quad('ashlar', on(a1, h1, D), on(a0, h1, D), on(a0, h1, 0), on(a1, h1, 0), INK.red)
      k.quad('ashlar', on(a1, h0, 0), on(a0, h0, 0), on(a0, h0, D), on(a1, h0, D), '#6e4634')
      k.quad('ashlar', on(a1, h0, 0), on(a1, h0, D), on(a1, h1, D), on(a1, h1, 0), '#7f6350')
      k.quad('ashlar', on(a0, h0, D), on(a0, h0, 0), on(a0, h1, 0), on(a0, h1, D), '#7f6350')
    }
    const e = side * 0.17
    bar(0, e, foot, neck)
    bar(side - e, side, foot, neck)
    bar(e, side - e, foot, foot + e)
    bar(e, side - e, neck - e, neck)
  })
  k.sweep('ashlar', ring, [[0, neck], [0.07 * s, neck + 0.05], [0.07 * s, neck + 0.14 * s], [0.02, neck + 0.18 * s], [0.02, neck + 0.46 * s], [0.1 * s, neck + 0.52 * s], [0.2 * s, neck + 0.62 * s], [0.2 * s, neck + 0.76 * s], [0.14 * s, neck + 0.8 * s], [-half * 0.62, neck + 1.06 * s]], INK.blond)
  const top = neck + 1.0 * s
  k.lathe('ashlar', ...at, [[0.34 * s, top], [0.3 * s, top + 0.12 * s], [0.14 * s, top + 0.2 * s], [0.16 * s, top + 0.28 * s]], INK.blond, whole ? 14 : 8)
  ball(k, 'ashlar', placed(at, 0, 0), [0, top + 0.56 * s, 0], [0.33 * s, 0.33 * s, 0.33 * s], INK.blond, whole ? 16 : 9, whole ? 10 : 5)
}

/** A ring or a part of one, upright: as scrolls are. */
const scroll = (k: Kit, put: Put, [x, y]: Spot, radius: number, from: number, to: number, steps: number, thick: number) =>
  tube(k, 'iron', Array.from({ length: steps + 1 }, (_, i) => {
    const [t, a] = [i / steps, from + (to - from) * i / steps]
    const r = radius * (1 - t * 0.55)
    return put(x + Math.cos(a) * r, y + Math.sin(a) * r, 0)
  }), thick, IRON, 4)

/** A leaf of the gate, tallest at its hinge: bars with spear heads, two rails and a band of rings. */
function leaf(k: Kit, put: Put, long: number, whole: boolean) {
  const top = (x: number) => 3.2 - 0.7 * Math.sin(x / long * Math.PI / 2)
  const n = whole ? 19 : 10
  const line = (from: number, to: number, high: (x: number) => number, r: number, steps = 1) => tube(k, 'iron', Array.from({ length: steps + 1 }, (_, i) => {
    const x = from + (to - from) * i / steps
    return put(x, high(x), 0)
  }), r, IRON)
  for (const x of [0.03, long - 0.03]) limb(k, 'iron', put(x, 0.03, 0), put(x, top(x) + 0.12, 0), 0.045, 0.045, IRON, 6, true)
  for (const h of [0.14, 1.2, 1.5]) line(0, long, () => h, 0.026)
  line(0, long, (x) => top(x) - 0.12, 0.028, whole ? 8 : 4)
  for (let i = 1; i < n; i++) {
    const x = long * i / n
    limb(k, 'iron', put(x, 0.14, 0), put(x, top(x), 0), 0.014, 0.014, IRON, 4)
    limb(k, 'iron', put(x, top(x), 0), put(x, top(x) + 0.17, 0), 0.034, 0.002, IRON, 4)
    if (!whole) continue
    const between = long * (i - 0.5) / n
    limb(k, 'iron', put(between, 0.14, 0), put(between, 1.2, 0), 0.011, 0.011, IRON, 3)
    scroll(k, put, [between, 1.35], 0.065, 0, 6.283, 7, 0.011)
  }
}

/** The double arch over the way in, with scrolls between its two bows, and the lantern that hangs from it. */
function arches(k: Kit, y: number, whole: boolean) {
  const { half, crown, high, line: v } = GATE
  const steps = whole ? 26 : 16
  const spring = high - 0.95
  const bow = (drop: number, t: number): Point => [-Math.cos(t * Math.PI) * (half + 0.05 - drop * 0.3), y + spring + Math.sin(t * Math.PI) * (crown - spring - drop), v]
  const GAP = 0.46
  for (const [drop, r] of [[0, 0.05], [GAP, 0.038]] as const) for (const out of whole ? [-0.16, 0.16] : [0]) tube(k, 'iron', Array.from({ length: steps + 1 }, (_, i): Point => {
    const [a, b, c] = bow(drop, i / steps)
    return [a, b, c + out]
  }), r, IRON, whole ? 6 : 4)
  const ties = whole ? 14 : 8
  for (let i = 1; i < ties; i++) {
    const [a, b] = [bow(0, i / ties), bow(GAP, i / ties)]
    limb(k, 'iron', a, b, 0.016, 0.016, IRON, 4)
    if (!whole) continue
    limb(k, 'iron', [a[0], a[1], v - 0.16], [a[0], a[1], v + 0.16], 0.014, 0.014, IRON, 3)
    if (i === ties - 1) continue
    const m = mixed(bow(0, (i + 0.5) / ties), bow(GAP, (i + 0.5) / ties), 0.5)
    const left = i < ties / 2
    for (const out of [-0.16, 0.16]) scroll(k, placed([0, v + out], 0, 0), [m[0], m[1]], 0.17, left ? 0.4 : 2.7, left ? 7.6 : -4.5, 11, 0.012)
  }
}

/** A lantern with six panes in an iron frame. Its light is a lamp of the place. */
function lantern(k: Kit, [u, v]: Spot, low: number, whole: boolean) {
  const [r, high] = [0.34, low + 0.74]
  const at = (i: number, by: number, y: number): Point => [u + Math.sin(i * Math.PI / 3) * by, y, v + Math.cos(i * Math.PI / 3) * by]
  k.lathe('glow', u, v, [[r * 0.6, low], [r * 0.94, high]], '#ffd9a0', 6)
  k.lathe('iron', u, v, [[0.02, low - 0.2], [0.05, low - 0.14], [r * 0.3, low - 0.07], [r * 0.68, low - 0.02], [r * 0.68, low + 0.04]], IRON, 6)
  k.lathe('iron', u, v, [[r * 1.02, high - 0.04], [r * 1.22, high + 0.02], [r * 1.2, high + 0.07], [r * 0.72, high + 0.26], [r * 0.4, high + 0.34], [r * 0.42, high + 0.46], [0.05, high + 0.56], [0.02, high + 0.62]], IRON, 6)
  for (let i = 0; i < 6; i++) limb(k, 'iron', at(i, r * 0.63, low), at(i, r * 0.98, high), 0.017, 0.017, IRON, 4)
  if (whole) for (let i = 0; i < 6; i++) limb(k, 'iron', at(i, r * 0.82, low + 0.37), at(i + 1, r * 0.82, low + 0.37), 0.009, 0.009, IRON, 3)
  return high + 0.6
}

/** Railings as long as a panel, with spear heads: a shape that is set down many times. */
const PANEL = 2.4
function panel(k: Parameters<Parameters<typeof many>[2]>[0]) {
  const high = RAILS - KERB
  const n = 17
  for (const h of [0.14, high - 0.2]) k.box('iron', [0, h, -0.02], [PANEL, h + 0.035, 0.02], IRON, 'b')
  for (let i = 0; i < n; i++) {
    const x = PANEL * (i + 0.5) / n
    limb(k, 'iron', [x, 0, 0], [x, high - 0.13, 0], 0.013, 0.013, IRON, 3)
    limb(k, 'iron', [x, high - 0.13, 0], [x, high, 0], 0.03, 0.002, IRON, 3)
  }
  limb(k, 'iron', [0, 0, 0], [0, high + 0.02, 0], 0.028, 0.028, IRON, 5)
  ball(k, 'iron', here, [0, high + 0.06, 0], [0.05, 0.06, 0.05], IRON, 5, 3)
  limb(k, 'iron', [0, high * 0.6, 0], [0, 0, -0.42], 0.014, 0.014, IRON, 3)
}

/** A kerb of sandstone with railings on it. `near` says how far of them is built bar by bar; the rest is drawn. */
function railings({ k, at }: Work, a: Spot, b: Spot, near: number, stands: Parameters<typeof many>[3][number][]) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const way: Spot = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const spot = (s: number, out = 0): Spot => [a[0] + way[0] * s - way[1] * out, a[1] + way[1] * s + way[0] * out]
  const n = Math.round(long / PANEL)
  const each = long / n
  const turn = Math.atan2(-way[1], way[0])
  const STEP = 4
  for (let i = 0; i < n; i += STEP) { // the kerb, in lengths that follow the ground
    const [s0, s1] = [i * each, Math.min(n, i + STEP) * each]
    const up = (s: number) => at(...spot(s))
    const ring = (s: number): Point[] => ([[-0.2, -0.4], [-0.2, KERB - 0.07], [-0.13, KERB], [0.13, KERB], [0.2, KERB - 0.07], [0.2, -0.4]] as const).map(([side, y]) => [spot(s, side)[0], up(s) + y, spot(s, side)[1]])
    const [p, q] = [ring(s0), ring(s1)]
    for (let j = 0; j + 1 < p.length; j++) k.quad('ashlar', p[j], q[j], q[j + 1], p[j + 1], j === 2 ? '#c4aa85' : INK.blond)
  }
  for (let i = 0; i < n; i++) {
    const [p, q] = [spot(i * each), spot((i + 1) * each)]
    const [y0, y1] = [at(...p) + KERB, at(...q) + KERB]
    if ((i + 0.5) * each < near) {
      stands.push({ at: [p[0], y0, p[1]], turn, size: [each / PANEL, 1, 1] })
      continue
    }
    const high = RAILS - KERB - 0.1
    k.quad('railing', [q[0], y1, q[1]], [p[0], y0, p[1]], [p[0], y0 + high, p[1]], [q[0], y1 + high, q[1]], IRON, [[(i + 1) * each, 0], [i * each, 0], [i * each, 1], [(i + 1) * each, 1]])
    limb(k, 'iron', [p[0], y0, p[1]], [p[0], y0 + high + 0.14, p[1]], 0.03, 0.03, IRON, 3)
    const SPEARS = 9
    for (let n = 0; n < SPEARS; n++) { // heads that are seen against the lawn, on every other bar
      const on = (t: number, up: number): Point => [p[0] + (q[0] - p[0]) * t, y0 + (y1 - y0) * t + high + up, p[1] + (q[1] - p[1]) * t]
      const t = (n + 0.5) / SPEARS
      k.tri('iron', on(t - 0.018, -0.03), on(t + 0.018, -0.03), on(t, 0.15), IRON)
    }
  }
}

export function gate(work: Work) {
  const { k, at, lamps, whole } = work
  const { half, pier: side, high, line: v, crown } = GATE
  const y = at(0, v)
  const middle = half + side / 2
  k.group = 'own gate'
  for (const u of [-middle, middle]) pier(k, [u, v], y, high, side, whole)
  for (const way of [-1, 1]) leaf(k, placed([way * (half - 0.06), v - 0.3], y, Math.PI / 2 + way * 0.06), half - 0.1, whole)
  arches(k, y, whole)
  const LOW = y + 4.5
  const head = lantern(k, [0, v], LOW, whole)
  limb(k, 'iron', [0, head - 0.04, v], [0, y + crown - 0.46, v], 0.014, 0.014, IRON, 4)
  lamps.push({ u: 0, v, y: LOW + 0.36, round: false })
  // the name: a small plate of brass with two engraved strokes, and no letters
  const [u, face, h] = [middle, v + side / 2 + 0.01, y + 2.8]
  k.box('gilt', [u - 0.35, h - 0.2, face - 0.01], [u + 0.35, h + 0.2, face + 0.035], INK.brass, '')
  for (const [wide, up] of [[0.22, 0.06], [0.14, -0.07]]) k.box('iron', [u - wide, h + up - 0.012, face + 0.03], [u + wide, h + up + 0.012, face + 0.039], '#4a3517', '')
  if (whole) for (const a of [-0.31, 0.31]) for (const b of [-0.16, 0.16]) ball(k, 'gilt', here, [u + a, h + b, face + 0.036], [0.014, 0.014, 0.01], '#e0bd72', 6, 3)
  // the threshold: two slabs of granite with a stop for the leaves
  k.box('ashlar', [-half, y - 0.3, v - 0.55], [half, y + 0.03, v + 0.55], '#9d9a95')

  k.group = 'own railings'
  const stands: Parameters<typeof many>[3][number][] = []
  const edge = middle + side / 2
  const built = (most: number) => (whole ? most : 0)
  railings(work, [edge, v], [EAST - 0.45, v], built(99), stands)
  railings(work, [-edge, v], [WEST + 0.45, v], built(99), stands)
  railings(work, [WEST, v - 0.45], [WEST, NORTH + 0.45], built(34), stands)
  many(work, 'own railing panel', panel, stands, { casts: false })
  for (const spot of [[WEST, SOUTH], [EAST, SOUTH], [WEST, NORTH], [EAST, NORTH]] as Spot[]) pier(k, spot, at(...spot), 2.9, 0.86, false)
}

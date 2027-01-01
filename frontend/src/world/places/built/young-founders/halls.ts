import type { Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { HALL, KERB, LOWER, PAINT, UPPER } from './measures'
import { around, band, box, type Flat, type Light, lights, plate, rod, round } from './parts'

// The two market halls of 1878 on either side of the school: slim iron columns with leafy heads, timber screens below, glass above, a cut
// fringe along the eaves, and broad crossing naves of iron and glass. Lit from within they glow like lanterns.

const { green: GREEN, cream: CREAM, sheet: SHEET } = PAINT
const DARK = '#243a3c'

/** What sets one hall apart: the middles of the naves that run back from the street, how wide they are, and its bays. */
interface Plan { u0: number; u1: number; v0: number; v1: number; naves: readonly number[]; wide: number; /** The nave that crosses them. */ cross: number; bay: number; /** Its sides that nobody comes near, clockwise from the south: they go without the smallest iron. */ plain: readonly number[] }

/** One wall from a column to the next: a panelled screen, glass over it, and the arched iron under the eaves. */
function bay(k: Kit, W: Wall, s0: number, s1: number, top: number, whole: boolean) {
  const [a, b, y] = [s0 + 0.16, s1 - 0.16, HALL.screen]
  k.face('boards', W, a, b, 0, y, -0.1, GREEN)
  k.block('painted', W, a, b, 0, 0.45, -0.1, 0, '#8d8676', 'b')
  k.block('painted', W, a, b, y - 0.12, y + 0.1, -0.1, 0.06, CREAM)
  if (whole) for (let i = 0, n = Math.max(2, Math.round((b - a) / 1.5)); i < n; i++) { // cream mouldings round every panel
    const [p, q] = [a + (b - a) * i / n + 0.12, a + (b - a) * (i + 1) / n - 0.12]
    for (const [p0, p1, y0, y1] of [[p, q, 0.62, 0.69], [p, q, 2.62, 2.69], [p, p + 0.07, 0.69, 2.62], [q - 0.07, q, 0.69, 2.62]]) k.face('painted', W, p0, p1, y0, y1, -0.07, CREAM)
  }
  const glass = (from: number, to: number, y0: number, y1: number) => k.quad('hallglass', W.at(to, y0, -0.08), W.at(from, y0, -0.08), W.at(from, y1, -0.08), W.at(to, y1, -0.08), CREAM, [[-to, y0], [-from, y0], [-from, y1], [-to, y1]])
  glass(a, b, y + 0.1, top)
  // a flat iron arch between the heads of the columns, cream on its edge
  const [middle, half, rise] = [(a + b) / 2, (b - a) / 2, Math.min(1.5, (b - a) * 0.24)]
  const steps = whole ? 8 : 4
  const arch = Array.from({ length: steps + 1 }, (_, i): Flat => [half - 2 * half * i / steps, top - 0.35 - rise * (Math.abs(1 - 2 * i / steps) ** 2.4)])
  band(k, 'painted', W, middle, arch.map(([x]) => [x, top] as const), arch, -0.06, 0.05, GREEN)
  band(k, 'painted', W, middle, arch.map(([x, h]) => [x, h + 0.09] as const), arch, -0.02, 0.09, CREAM)
  if (!whole) return
  for (const x of [1 / 3, 2 / 3]) k.block('iron', W, a + (b - a) * x - 0.04, a + (b - a) * x + 0.04, y, top - 0.3, -0.08, 0.02, GREEN, 'tb')
  for (const side of [-1, 1]) for (let i = 1; i < 4; i++) { // rings in the corners of the arch
    const r = 0.3 - i * 0.055
    const ring = round(side * (half - 0.34 - (i - 1) * 0.62 * Math.min(1, half / 3)), top - 0.42, r, 14)
    band(k, 'painted', W, middle, ring, ring.map(([x, h]): Flat => [x * 1 + (side * (half - 0.34 - (i - 1) * 0.62 * Math.min(1, half / 3)) - x) * 0.24, h + (top - 0.42 - h) * 0.24]), 0, 0.07, CREAM)
  }
}

/** A slim cast column with a moulded foot and a head of leaves. */
function column(k: Kit, [u, v]: Spot, top: number, whole: boolean) {
  const sides = whole ? 12 : 6
  k.lathe('painted', u, v, [[0.34, -0.2], [0.34, 0.5], [0.26, 0.62], [0.2, 0.7], [0.17, 1], [0.15, top - 1.9]], GREEN, sides)
  k.lathe('painted', u, v, [[0.19, top - 1.95], [0.23, top - 1.88], [0.18, top - 1.8], [0.17, top - 1.6], [0.33, top - 1.3], [0.2, top - 1.26], [0.3, top - 1.02], [0.24, top - 0.98]], CREAM, sides)
  k.box('painted', [u - 0.24, top - 1, v - 0.24], [u + 0.24, top, v + 0.24], GREEN)
}

/** The gable of a nave: three round-headed lights with a fan of bars over them, a rim of cut iron, and a finial. */
function gable(k: Kit, W: Wall, s: number, wide: number, whole: boolean) {
  const { eaves, ridge } = HALL
  const half = wide / 2
  const rise = (x: number) => ridge - 0.25 - Math.abs(x) / half * (ridge - HALL.nave)
  const shape: Flat[] = [[-half, eaves], [half, eaves], [half, rise(half)], [0, rise(0)], [-half, rise(half)]]
  const steps = whole ? 12 : 7
  const heads = [[0, half * 0.27, 10.9], [-half * 0.6, half * 0.24, 9.85], [half * 0.6, half * 0.24, 9.85]].map(([x, r, spring]) => ({ x, r, spring, line: [...round(x, spring, r, steps, 0, Math.PI), [x - r, eaves + 0.35] as const, [x + r, eaves + 0.35] as const] as Flat[] }))
  plate(k, 'painted', W, s, shape, 0.02, GREEN, { holes: heads.map(({ line }) => line.toReversed()) })
  plate(k, 'painted', W, s, shape, -0.3, DARK, { back: true, holes: heads.map(({ line }) => line.toReversed()) })
  for (const { x, r, spring, line } of heads) {
    k.quad('hallglass', W.at(s - x + r, eaves + 0.3, -0.06), W.at(s - x - r, eaves + 0.3, -0.06), W.at(s - x - r, spring + r, -0.06), W.at(s - x + r, spring + r, -0.06), CREAM, [[x - r, eaves + 0.3], [x + r, eaves + 0.3], [x + r, spring + r], [x - r, spring + r]])
    const closed = [...line, line[0]]
    band(k, 'painted', W, s, closed.map(([a, b]): Flat => [x + (a - x) * 1.1, b > spring ? spring + (b - spring) * 1.1 : b < eaves + 0.4 ? b - 0.1 : b]), closed, -0.05, 0.1, CREAM)
    if (whole) for (let i = 1; i < 6; i++) rod(k, 'painted', W.at(s - x, spring, -0.02), W.at(s - x - Math.cos(i / 6 * Math.PI) * r, spring + Math.sin(i / 6 * Math.PI) * r, -0.02), 0.035, CREAM, 4)
  }
  k.block('painted', W, s - half, s + half, eaves - 0.1, eaves + 0.2, 0, 0.16, CREAM)
  const edge: Flat[] = [[half + 0.5, rise(half) - 0.22], [0, ridge + 0.12], [-half - 0.5, rise(half) - 0.22]]
  band(k, 'painted', W, s, edge, edge.map(([x, y]): Flat => [x, y - 0.32]), -0.35, 0.3, CREAM, '#a59c84')
  for (const [[xa, ya], [xb, yb]] of [[edge[0], edge[1]], [edge[1], edge[2]]]) { // and the fringe below it
    const long = Math.hypot(xb - xa, yb - ya)
    k.quad('fringe', W.at(s - xb, yb - 0.72, 0.28), W.at(s - xa, ya - 0.72, 0.28), W.at(s - xa, ya - 0.3, 0.28), W.at(s - xb, yb - 0.3, 0.28), CREAM, [[long, 0], [0, 0], [0, 0.42], [long, 0.42]])
  }
  const [u, v] = W.spot(s, 0)
  k.lathe('painted', u, v, [[0.16, ridge], [0.16, ridge + 0.3], [0.08, ridge + 0.4], [0.22, ridge + 0.72], [0.05, ridge + 1], [0.03, ridge + 1.7], [0, ridge + 1.75]], CREAM, 7)
}

/** A nave of glass and sheet iron over the lower roofs: upright glazing, two slopes, and a louvred ridge. */
function nave(k: Kit, [u0, v0, u1, v1]: readonly [number, number, number, number], along: 'u' | 'v') {
  const { nave: foot, eaves, ridge } = HALL
  const at = (p: number, y: number, q: number) => (along === 'v' ? [q, y, p] as const : [p, y, q] as const)
  const [p0, p1, q0, q1] = along === 'v' ? [v0, v1, u0, u1] : [u0, u1, v0, v1]
  const middle = (q0 + q1) / 2
  const quad = (finish: string, corners: readonly [number, number, number][], colour: string, metres?: readonly Spot[], flip = false) => {
    const pts = corners.map(([p, y, q]) => at(p, y, q))
    const order = (along === 'v') !== flip ? [1, 0, 3, 2] : [0, 1, 2, 3]
    k.quad(finish, pts[order[0]], pts[order[1]], pts[order[2]], pts[order[3]], colour, metres && [metres[order[0]], metres[order[1]], metres[order[2]], metres[order[3]]])
  }
  for (const side of [1, -1]) {
    const q = side > 0 ? q1 : q0
    const flip = side < 0
    quad('hallglass', [[p0, eaves, q], [p1, eaves, q], [p1, foot, q], [p0, foot, q]], CREAM, [[p0, eaves], [p1, eaves], [p1, foot], [p0, foot]], flip)
    quad('marketroof', [[p0 - 0.3, foot - 0.2, q + side * 0.45], [p1 + 0.3, foot - 0.2, q + side * 0.45], [p1 + 0.3, ridge, middle], [p0 - 0.3, ridge, middle]], SHEET, [[p0, 0], [p1, 0], [p1, 9], [p0, 9]], flip)
    quad('painted', [[p0 - 0.3, foot - 0.36, q + side * 0.5], [p1 + 0.3, foot - 0.36, q + side * 0.5], [p1 + 0.3, foot - 0.14, q + side * 0.5], [p0 - 0.3, foot - 0.14, q + side * 0.5]], CREAM, undefined, flip)
    quad('painted', [[p0, ridge - 0.35, middle + side * 1], [p1, ridge - 0.35, middle + side * 1], [p1, ridge + 0.62, middle + side * 1], [p0, ridge + 0.62, middle + side * 1]], DARK, undefined, flip)
    for (let i = 0; i < 3; i++) quad('painted', [[p0, ridge - 0.22 + i * 0.26, middle + side * 1.14], [p1, ridge - 0.22 + i * 0.26, middle + side * 1.14], [p1, ridge - 0.06 + i * 0.26, middle + side * 1.01], [p0, ridge - 0.06 + i * 0.26, middle + side * 1.01]], CREAM, undefined, flip)
    quad('marketroof', [[p0 - 0.3, ridge + 0.55, middle + side * 1.3], [p1 + 0.3, ridge + 0.55, middle + side * 1.3], [p1 + 0.3, ridge + 1.15, middle], [p0 - 0.3, ridge + 1.15, middle]], '#7c8184', [[2.2, 0], [2.3, 0], [2.3, 1], [2.2, 1]].map(([x, y]): Spot => [x - 1.8, y]), flip)
  }
  for (const p of [p0, p1]) for (const way of [1, -1]) k.tri('painted', at(p, ridge + 0.5, middle - way * 1.2), at(p, ridge + 0.5, middle + way * 1.2), at(p, ridge + 1.12, middle), CREAM)
}

function hall(work: Work, { u0, u1, v0, v1, naves, wide, cross, bay: pitch, plain }: Plan, name: string) {
  const { k } = work
  const { eaves, nave: foot } = HALL
  k.group = `own ${name}`
  const middle = (v0 + v1) / 2
  const ring = box(u0, v0, u1, v1)
  around(ring).forEach((W, side) => {
    const whole = work.whole && !plain.includes(side)
    const gables = side % 2 ? [W.length / 2] : naves.map((u) => W.along(u))
    const across = side % 2 ? cross : wide
    // columns at the corners of every nave, and as many between as the bays ask for
    const stops = [0, W.length, ...gables.flatMap((s) => [s - across / 2, s + across / 2])].sort((a, b) => a - b)
    const posts = stops.flatMap((from, i) => {
      if (i === stops.length - 1) return [from]
      const n = Math.max(1, Math.round((stops[i + 1] - from) / pitch))
      return Array.from({ length: n }, (_, j) => from + (stops[i + 1] - from) * j / n)
    })
    posts.forEach((s, i) => {
      if (i < posts.length - 1) {
        bay(k, W, s, posts[i + 1], eaves - 0.2, whole)
        column(k, W.spot(s, 0), eaves, whole)
      }
    })
    for (const s of gables) gable(k, W, s, across, whole)
    // the gutter, and under it the fringe
    const runs = gables.length ? [[0, gables[0] - across / 2], ...gables.map((s, i) => [s + across / 2, i + 1 < gables.length ? gables[i + 1] - across / 2 : W.length])] : [[0, W.length]]
    for (const [s0, s1] of runs) if (s1 > s0 + 0.1) {
      k.block('painted', W, s0, s1, eaves - 0.2, eaves + 0.12, -0.3, 0.42, CREAM)
      k.quad('fringe', W.at(s1, eaves - 0.62, 0.4), W.at(s0, eaves - 0.62, 0.4), W.at(s0, eaves - 0.18, 0.4), W.at(s1, eaves - 0.18, 0.4), CREAM, [[s1, 0], [s0, 0], [s0, 0.44], [s1, 0.44]])
    }
  })
  // lean-to roofs in the corners between the naves, rising towards them
  const [w, c, low] = [wide / 2, cross / 2, eaves + 0.1]
  const edges = [u0, ...naves.flatMap((u) => [u - w, u + w]), u1]
  for (let i = 0; i < edges.length; i += 2) for (const side of [-1, 1]) {
    const [a, b] = [edges[i], edges[i + 1]]
    const [out, inn] = [side < 0 ? v0 : v1, middle + side * c]
    const top = foot - 0.45
    if (i && i < edges.length - 2) { // between two naves it slopes to the street alone
      const pts = [[a, low, out], [b, low, out], [b, top, inn], [a, top, inn]] as const
      k.quad('marketroof', pts[side < 0 ? 1 : 0], pts[side < 0 ? 0 : 1], pts[side < 0 ? 3 : 2], pts[side < 0 ? 2 : 3], SHEET)
      continue
    }
    const [from, to] = i ? [b, a] : [a, b] // the outer end, and the nave's side
    const [p, q, r, s] = [[from, low, out], [to, low, out], [to, top, inn], [from, low, inn]] as const
    const flip = (i > 0) !== (side < 0)
    for (const [x, y, z] of [[p, q, r], [p, r, s]]) {
      if (flip) k.quad('marketroof', x, z, y, y, SHEET, [x, z, y, y].map(([u, , v]): Spot => [y === r ? v : u, 0]))
      else k.quad('marketroof', x, y, z, z, SHEET, [x, y, z, z].map(([u, , v]): Spot => [y === r ? v : u, 0]))
    }
  }
  for (const u of naves) nave(k, [u - w, v0, u + w, v1], 'v')
  nave(k, [u0, middle - c, u1, middle + c], 'u')
}

export function halls(work: Work) {
  hall(work, { ...UPPER, naves: [(UPPER.u0 + UPPER.u1) / 2], wide: 15, cross: 13, bay: 7, plain: [2] }, 'upper market')
  hall(work, { ...LOWER, naves: [LOWER.u1 - 20, LOWER.u0 + 20], wide: 15, cross: 14, bay: 6.4, plain: [1, 2] }, 'lower market')
  // broad light from their windows on the pavements round them
  const all: Light[] = []
  const pool = (u: number, v: number, reach = 7.5) => all.push({ at: [u, 4, v], colour: '#ffca8c', glow: 0.01, reach, ground: KERB, strength: 0.2 })
  for (const { u0, u1, v0, v1 } of [UPPER, LOWER]) {
    for (let u = u0 + 4; u < u1; u += 7) pool(u, v1 + 3)
    for (let v = v0 + 4; v < v1; v += 8) for (const u of [u0 - 3.4, u1 + 3.4]) pool(u, v)
  }
  lights(work, all, 'own market')
}

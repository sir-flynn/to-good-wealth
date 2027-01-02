import { type Point, type Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import type { Work } from '../kind'
import { mix, Pencil, standing } from './draw'
import { from, SILVER, SKIN, TERMINAL } from './measures'

const { middle: MIDDLE, west: WEST, east: EAST, long: LONG, low: LOW, high: HIGH } = TERMINAL
const HALF = LONG / 2
/** How far to either side of the middle the front bends. */
const BEND = 13
const STEP = 0.5

/** The plan of its front: a line that runs east and turns a little to the left halfway, kept every half metre. */
const plan = (() => {
  const heading = (s: number) => WEST - 90 + (EAST - WEST) * smooth(-BEND, BEND, s)
  const n = HALF / STEP + 20
  const spots: Spot[] = []
  for (const way of [-1, 1]) {
    let [u, v] = MIDDLE
    for (let i = 0; i <= n; i++) {
      spots[way * i + n] = [u, v]
      const [du, dv] = from(heading((i + 0.5) * STEP * way), STEP * way)
      u += du
      v += dv
    }
  }
  return { heading, at: (s: number): Spot => {
    const t = Math.min(n * 2 - 0.001, Math.max(0, s / STEP + n))
    const [[a, b], [c, d]] = [spots[Math.floor(t)], spots[Math.floor(t) + 1]]
    return [mix(a, c, t % 1), mix(b, d, t % 1)]
  } }
})()

/** How much the skin swells out round the hall in the middle. */
const round = (s: number) => Math.exp(-((s / 11) ** 2))
const deep = (s: number) => 19 + 16 * Math.exp(-((s / 17) ** 2))
/** A spot so far along the front and so far before it. */
export function spot(s: number, out = 0): Spot {
  const [u, v] = plan.at(s)
  const [du, dv] = from(plan.heading(s) + 90, out + 4.5 * round(s))
  return [u + du, v + dv]
}
const on = (s: number, out: number, y: number): Point => {
  const [u, v] = spot(s, out)
  return [u, y, v]
}
export const facingAt = (s: number) => plan.heading(s) + 90

/** The section, like the front of an aircraft's wing: from under its edge, round its nose and back over the roof. The last two are shares of its depth. */
const NOSE: readonly Spot[] = [[-2.3, 4], [-0.7, 4.02], [0.7, 4.45], [1.65, 5.5], [2.25, 6.9], [2.5, 8.6], [2.3, 10.2], [1.6, 11.6], [0.3, 12.55], [-1.8, 13], [-5, 13.05]]
function section(b: number, s: number): Spot {
  const D = deep(s)
  const points: Spot[] = [...NOSE, [-D * 0.55, 12.5], [-D, 10.9]]
  const t = Math.min(points.length - 1.0001, Math.max(0, b * (points.length - 1)))
  const i = Math.floor(t)
  const f = t - i
  const pick = (n: number) => points[Math.min(points.length - 1, Math.max(0, n))]
  const [p, q, r, w] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)]
  const curve = (k: 0 | 1) => 0.5 * (2 * q[k] + (r[k] - p[k]) * f + (2 * p[k] - 5 * q[k] + 4 * r[k] - w[k]) * f * f + (3 * q[k] - p[k] - 3 * r[k] + w[k]) * f ** 3)
  return [curve(0), LOW + (curve(1) - LOW) * (1 + 0.14 * round(s))]
}
/** Where on the section's front a height is reached. */
const reaching = (y: number) => {
  let b = 0.1
  while (section(b, HALF)[1] < y) b += 0.002
  return b
}
const SLOTS = [[reaching(5.9), reaching(7.3)], [reaching(9.5), reaching(10.9)]] as const
const TOP = NOSE.length / (NOSE.length + 1)

/** The ends are cut off slanting, further out at the top. */
const cut = (y: number) => HALF - (HIGH + 1 - y) * 0.42
const body = (sunk = 0) => (a: number, b: number): Point => {
  const t = a * 2 - 1
  const rough = section(b, t * HALF)
  const s = t * cut(rough[1])
  const [out, y] = section(b, s)
  return on(s, out - sunk, y)
}

function shell(pen: Pencil, fine: boolean) {
  const n = fine ? 90 : 40
  const metres = (a: number, b: number) => [(a - 0.5) * LONG, b * 24] as const
  const lay = (b0: number, b1: number, rows: number, a0 = 0, a1 = 1, across = n) => pen.sheet('shingles', Math.max(1, Math.round(across * (a1 - a0))), rows, body(), SKIN, { metres, from: [a0, b0], to: [a1, b1] })
  const [[l0, l1], [u0, u1]] = SLOTS
  const rows = (want: number) => (fine ? want : Math.ceil(want / 2))
  lay(0, l0, rows(6))
  lay(l1, u0, rows(3))
  lay(u1, TOP, rows(6))
  pen.sheet('skin', n / 2, 3, body(), SILVER, { metres, from: [0, TOP], to: [1, 1] })
  // two long slots, sunk in the skin: the lower breaks off on either side of the hall, the upper runs the whole way
  for (const [b0, b1, pieces] of [[l0, l1, [[0.035, 0.36], [0.64, 0.965]]], [u0, u1, [[0.05, 0.95]]]] as const) {
    let last = 0
    for (const [a0, a1] of pieces) {
      lay(b0, b1, rows(2), last, a0)
      last = a1
      const across = Math.round(n * (a1 - a0))
      const along = (a: number, b: number) => [a * LONG, (b - b0) / (b1 - b0) * 1.4] as const
      pen.sheet('slot', across, 1, body(0.45), '#1a2026', { metres: along, from: [a0, b0], to: [a1, b1] })
      for (const [b, flip] of [[b0, false], [b1, true]] as const) pen.sheet('steel', across, 1, (a, h) => body((1 - h) * 0.45)(a, b), '#8d9499', { flip: !flip, from: [a0, 0], to: [a1, 1] })
      for (const [a, flip] of [[a0, false], [a1, true]] as const) pen.sheet('steel', 1, 2, (h, b) => body(h * 0.45)(a, b), '#8d9499', { flip, from: [0, b0], to: [1, b1] })
    }
    lay(b0, b1, rows(2), last, 1)
  }
  const N = fine ? 26 : 13
  for (const end of [0, 1]) { // the cut ends, all glass in a bright frame
    const rim = Array.from({ length: N + 1 }, (_, i) => body()(end, i / N))
    const hub = on((end * 2 - 1) * cut(8), -7, 8)
    const ahead = from(facingAt((end * 2 - 1) * cut(8)), 1)
    for (let i = 0; i < N; i++) {
      const [a, b] = end ? [rim[i], rim[i + 1]] : [rim[i + 1], rim[i]]
      const at = (p: Point): Spot => [(p[0] - hub[0]) * ahead[0] + (p[2] - hub[2]) * ahead[1] + 30, p[1] - LOW]
      pen.quad('slot', hub, b, a, a, '#1d242b', [at(hub), at(b), at(a), at(a)])
      if (fine) pen.bar('steel', rim[i], rim[i + 1], 0.13, '#cfd3d5', 5)
    }
    const [back, front] = [rim[N], rim[0]].map((p): [Point, Spot] => [p, [(p[0] - hub[0]) * ahead[0] + (p[2] - hub[2]) * ahead[1] + 30, p[1] - LOW]])
    const [p, q] = end ? [front, back] : [back, front]
    pen.quad('slot', p[0], q[0], hub, hub, '#1d242b', [p[1], q[1], [30, 4], [30, 4]])
  }
  // behind: a plain wall with a band of glass
  pen.sheet('skin', n / 2, 1, (a, b) => on(mix(53, -53, a), -deep(mix(53, -53, a)) + 0.3, b * 10.8), '#b3b8bb', { metres: (a, b) => [a * LONG, b * 10] })
  for (const y of [1, 5.2, 8]) pen.sheet('slot', n / 2, 1, (a, b) => on(mix(50, -50, a), -deep(mix(50, -50, a)) + 0.24, y + b * 1.9), '#1a2026', { metres: (a, b) => [a * LONG, b * 1.9] })
}

const GLASS = 0.5
/** Everything under the wing: clear glass from floor to ceiling, two rows of white columns, and the lounge behind. */
function ground(pen: Pencil, k: Work['k'], fine: boolean) {
  const n = fine ? 120 : 26
  const end = cut(2) - 0.6
  const along = (a: number) => mix(-end, end, a)
  const back = (s: number) => -11 - 8 * round(s / 1.4)
  const line = (out: number | ((s: number) => number), y0: number, y1: number) => (a: number, b: number): Point => on(along(a), typeof out === 'number' ? out : out(along(a)), mix(y0, y1, b))
  const metres = (a: number, b: number) => [along(a), b * LOW] as const
  k.group = 'own terminal lounge'
  pen.sheet('inside', n, 2, (a, b) => on(along(a), mix(back(along(a)), GLASS * -3.2, b), 0.05), '#8f8472', { flip: true, metres: (a, b) => [along(a), b * 10] })
  pen.sheet('inside', n, 1, (a, b) => on(along(a), mix(back(along(a)), -1.6, b), LOW - 0.06), '#d8cdb9')
  pen.sheet('inside', n, 1, line(back, 0, LOW), (a) => (Math.floor(along(a) / 5.2) % 3 ? '#b09774' : Math.floor(along(a) / 0.45) % 2 ? '#6f5238' : '#4f3826'), { metres })
  pen.sheet('glow', n, 1, line((s) => back(s) + 0.12, LOW - 0.34, LOW - 0.26), '#ffdca6', { metres })
  for (const side of [-1, 1]) pen.quad('inside', on(side * end, side > 0 ? -1.7 : back(end), 0), on(side * end, side > 0 ? back(end) : -1.7, 0), on(side * end, side > 0 ? back(end) : -1.7, LOW), on(side * end, side > 0 ? -1.7 : back(end), LOW), '#a58f70')
  for (const side of [-1, 1]) { // and its ends, of dark glass over a plain foot, as deep as the wing above
    const [s, n0, f0] = [side * (end + 0.12), -1.7, 0.3 - deep(53)]
    const across = (y0: number, y1: number, finish: string, tone: string) => {
      const [a, b] = side > 0 ? [n0, f0] : [f0, n0]
      pen.quad(finish, on(s, a, y0), on(s, b, y0), on(s, b, y1), on(s, a, y1), tone, [[0, 0], [n0 - f0, 0], [n0 - f0, 1.4], [0, 1.4]])
    }
    const gable: [Point, Point, Point] = [on(s, n0, LOW + 0.3), on(s, f0, LOW + 0.3), on(s, f0, 10.7)]
    if (side > 0) pen.tri('skin', ...gable, '#aab0b4')
    else pen.tri('skin', gable[1], gable[0], gable[2], '#aab0b4')
    across(0, 0.5, 'steel', '#8f959a')
    across(0.5, LOW + 0.4, 'slot', '#1d242b')
  }
  for (let s = -51; s <= 51; s += fine ? 3 : 6) { // lamps let into the ceiling, in two lines
    for (const out of [-3.4, -7]) {
      const [u, v] = spot(s, out)
      k.cap('glow', [[u - 0.3, v - 0.3], [u + 0.3, v - 0.3], [u + 0.3, v + 0.3], [u - 0.3, v + 0.3]], LOW - 0.1, '#ffe9c4')
      pen.box('glow', [u - 0.28, LOW - 0.16, v - 0.28], [u + 0.28, LOW - 0.1, v + 0.28], '#ffe7bd', '')
    }
  }
  for (const [s, wide, tone] of [[-40, 4, '#5a3a6b'], [-24, 3, '#31566b'], [22, 3.4, '#b06a3a'], [41, 4.4, '#3f5f4c']] as const) { // pictures on the wall of the lounge
    pen.sheet('inside', 2, 1, (a, b) => on(s + (a - 0.5) * (wide + 0.3), back(s) + 0.06, mix(0.95, 3.05, b)), '#e9e2d2')
    // a land of hills under a wide sky, each in tones of its own
    pen.sheet('inside', fine ? 14 : 4, fine ? 10 : 4, (a, b) => on(s + (a - 0.5) * wide, back(s) + 0.1, mix(1.1, 2.9, b)), (a, b) => (b > 0.62 + 0.1 * Math.sin(a * 5 + s) ? (b > 0.86 ? '#9fb4bd' : '#d9c7a2') : b > 0.34 + 0.12 * Math.sin(a * 7 + s * 2) ? tone : '#5b5140'))
  }
  const seat = (s: number, out: number, turn: number, wide: number, tone: string) => {
    const sofa = standing(k, spot(s, out), 0.05, turn - plan.heading(s) * Math.PI / 180)
    sofa.soft('inside', [-wide / 2, 0.1, -0.42], [wide / 2, 0.45, 0.42], tone, 0.3, fine ? 5 : 3)
    sofa.soft('inside', [-wide / 2, 0.35, -0.5], [wide / 2, 0.86, -0.24], tone, 0.35, fine ? 5 : 3)
  }
  for (const [i, s] of [-47, -35, -27, 17, 29, 37, 47].entries()) for (const side of [-1, 1]) seat(s + side * 1.6, -4.6, side * 1.5, 1.9, ['#e0d5c0', '#5a3a6b', '#8f9a86'][i % 3])
  k.group = 'own terminal hall'
  // the stair: white steps that wind up round a white drum, with a rim of light
  const [cu, cv] = spot(0, -11.5)
  const treads = fine ? 22 : 12
  pen.turned('inside', [cu, 0, cv], [cu, 4, cv], [[0.5, 0], [0.5, 4]], '#f0ece2', 14)
  for (let i = 0; i < treads; i++) {
    const [t0, t1] = [i / treads * 5.2 + 0.4, (i + 1.15) / treads * 5.2 + 0.4]
    const [y, r] = [LOW * (i + 1) / treads, 3.1]
    const at = (t: number, far: number, high: number): Point => [cu + Math.sin(t) * far, high, cv + Math.cos(t) * far]
    pen.quad('inside', at(t0, 0.5, y), at(t0, r, y), at(t1, r, y), at(t1, 0.5, y), '#f3efe6')
    pen.quad('inside', at(t0, r, y - 0.34), at(t1, r, y - 0.34), at(t1, r, y + 0.9), at(t0, r, y + 0.9), '#e9e4d8')
    pen.quad('glow', at(t0, r + 0.02, y - 0.3), at(t1, r + 0.02, y - 0.3), at(t1, r + 0.02, y - 0.22), at(t0, r + 0.02, y - 0.22), '#ffe2ae')
    pen.quad('inside', at(t0, 0.5, y - 0.3), at(t0, r, y - 0.3), at(t0, r, y), at(t0, 0.5, y), '#cfc8ba')
  }
  // the desk, where somebody knows your name
  pen.sheet('inside', 10, 1, (a, b) => on((a - 0.5) * 7 + 9, -7 + Math.cos((a - 0.5) * 2.4) * 1.2, b * 1.1), '#efeade')
  pen.sheet('inside', 10, 1, (a, b) => on((a - 0.5) * 7 + 9, -7.6 + b * 0.7 + Math.cos((a - 0.5) * 2.4) * 1.2, 1.12), '#5a4634', { flip: true })

  k.group = 'own terminal front'
  pen.sheet('glassroof', n, 1, line(-1.9, 0.1, LOW), '#9fb0b4', { metres })
  pen.sheet('steel', n, 1, line(-1.84, 0, 0.16), '#9fa4a8', { metres })
  for (let i = 0; i <= (fine ? 38 : 19); i++) {
    const s = mix(-end, end, i / (fine ? 38 : 19))
    pen.bar('steel', on(s, -1.88, 0), on(s, -1.88, LOW), 0.045, '#b9bdc0', 4)
  }
  for (let s = -49.5; s <= 50; s += 9) for (const out of [-0.75, -7.6]) {
    const [u, v] = spot(s, out)
    if (Math.abs(s) > 5 || out > -2) pen.turned(out > -2 ? 'gloss' : 'inside', [u, 0, v], [u, LOW, v], [[0.32, 0], [0.31, 0.12], [0.25, 0.16], [0.25, LOW + 0.05]], '#e6e3da', fine ? 18 : 9)
  }
}

/** Over the door: a deep round canopy that is a terrace, on two columns, with a rail of glass. */
function canopy(pen: Pencil, k: Work['k'], fine: boolean) {
  k.group = 'own terminal canopy'
  const [wide, out, top] = [9.5, 6, 4.02]
  const edge = (a: number, grow = 0): Spot => {
    const t = (a - 0.5) * Math.PI
    return spot(Math.sin(t) * (wide + grow), -0.6 + Math.cos(t) ** 0.7 * (out + grow))
  }
  const n = fine ? 28 : 14
  const rim = (y0: number, y1: number, g0: number, g1: number, finish: string, tone: string) => pen.sheet(finish, n, 1, (a, b) => {
    const [u, v] = edge(a, mix(g0, g1, b))
    return [u, mix(y0, y1, b), v]
  }, tone)
  rim(top - 0.5, top - 0.2, -0.5, 0.05, 'steel', '#c6cacd')
  rim(top - 0.2, top, 0.05, 0, 'steel', '#d4d8da')
  rim(top, top + 1.05, -0.2, -0.2, 'glassroof', '#a9babd')
  rim(top + 1.05, top + 1.1, -0.2, -0.2, 'steel', '#e0e2e3')
  const ring = Array.from({ length: n + 1 }, (_, i) => edge(i / n))
  k.cap('paving', ring, top, '#a9a196')
  const under = Array.from({ length: n + 1 }, (_, i) => edge(i / n, -0.5))
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [under[i], under[i + 1], spot(0, -0.6)]
    k.tri('painted', [c[0], top - 0.5, c[1]], [b[0], top - 0.5, b[1]], [a[0], top - 0.5, a[1]], '#d9d5ca')
  }
  for (const [s, o] of [[-6, 3.4], [-3, 4.3], [0, 4.6], [3, 4.3], [6, 3.4], [-4, 1.4], [4, 1.4], [0, 1.6]]) {
    const [u, v] = spot(s, o)
    pen.turned('glow', [u, top - 0.53, v], [u, top - 0.49, v], [[0, 0], [0.22, 0], [0.22, 0.03]], '#ffedc8', 10)
  }
  for (const s of [-6.2, 6.2]) {
    const [u, v] = spot(s, 3)
    pen.turned('gloss', [u, 0, v], [u, top, v], [[0.25, 0], [0.24, 0.12], [0.19, 0.16], [0.19, top - 0.5]], '#e6e3da', 18)
  }
  // the doors slide apart in a frame of their own, which stands a little before the glass
  for (const s of [-2.1, 0, 2.1]) pen.bar('steel', on(s, -1.7, 0), on(s, -1.7, 2.9), 0.07, '#6f757a', 5)
  pen.bar('steel', on(-2.1, -1.7, 2.9), on(2.1, -1.7, 2.9), 0.1, '#6f757a', 5)
  if (fine) for (const s of [-8, 8]) { // olive-green box in round tubs on either side
    const [u, v] = spot(s, 6)
    pen.turned('gloss', [u, 0, v], [u, 1, v], [[0.42, 0], [0.55, 0.75]], '#d8d4ca', 24)
    pen.turned('lead', [u, 0, v], [u, 1, v], [[0.55, 0.75], [0.48, 0.75], [0.46, 0.66], [0, 0.66]], '#4a4036', 24)
  }
}

/** How high the roof is so far behind the front. */
function lid(s: number, out: number) {
  let b = TOP - 0.1
  while (b < 1 && section(b, s)[0] > out) b += 0.004
  return section(b, s)[1]
}

/** On the roof: an oval of glass over the stair, long low rooflights, and a screen of silver slats round the fans. */
function roof(pen: Pencil, k: Work['k'], fine: boolean) {
  k.group = 'own terminal roof'
  const n = fine ? 28 : 14
  const [cu, cv] = spot(0, -13)
  const y = lid(0, -13)
  const ring = (r0: number, r1: number, y0: number, y1: number, finish: string, tone: string) => pen.sheet(finish, n, 1, (a, b) => {
    const t = a * Math.PI * 2
    const r = mix(r0, r1, b)
    return [cu + Math.sin(t) * r * 1.3, mix(y0, y1, b), cv + Math.cos(t) * r]
  }, tone, { metres: (a, b) => [a * 24, b * 1.4] })
  ring(4.1, 4, y - 0.8, y + 0.5, 'steel', '#d4d8da')
  ring(4, 2.2, y + 0.5, y + 1.2, 'slot', '#27313a')
  ring(2.2, 0, y + 1.2, y + 1.45, 'slot', '#27313a')
  const strip = (s0: number, s1: number, o0: number, o1: number, high: number, top: string, side: string, tone: string) => {
    const m = fine ? 10 : 4
    const at = (s: number, o: number, up: number) => on(s, o, lid(s, o) + up)
    pen.sheet(top, m, 1, (a, b) => at(mix(s0, s1, a), mix(o1, o0, b), high), tone, { flip: true, metres: (a, b) => [a * (s1 - s0), b * 1.4] })
    for (const [o, flip] of [[o0, false], [o1, true]] as const) pen.sheet(side, m, 1, (a, b) => at(mix(s0, s1, a), o, mix(-0.3, high, b)), '#aab0b4', { flip, metres: (a, b) => [a * (s1 - s0), b * high] })
    for (const [s, flip] of [[s0, true], [s1, false]] as const) pen.sheet(side, 1, 1, (a, b) => at(s, mix(o0, o1, a), mix(-0.3, high, b)), '#aab0b4', { flip: !flip, metres: (a, b) => [a * (o0 - o1), b * high] })
  }
  for (const s of [-46, -31, 19, 34]) strip(s, s + 12, -7.4, -8.8, 0.34, 'slot', 'steel', '#27313a')
  for (const s of [-40, 24]) strip(s, s + 17, -11.5, -16, 1.5, 'lead', 'ribbed', '#7c8286')
}

export function terminal(work: Work) {
  const { k, whole, plant } = work
  const pen = new Pencil(k)
  k.group = 'own terminal skin'
  shell(pen, whole)
  ground(pen, k, whole)
  canopy(pen, k, whole)
  roof(pen, k, whole)
  if (whole) plant('bush', [-8, 8].map((s) => ({ at: spot(s, 6), y: 0.55, high: 1.25, wide: 0.72 })), 3)
}

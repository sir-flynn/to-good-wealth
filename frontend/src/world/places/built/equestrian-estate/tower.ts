import type { Point, Spot } from '../../kit/building/Faces'
import { type Wall, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { COATS, horse, POSES } from './horse'
import { Skin } from './loft'
import { ARCH, CLOCK, DRESSED, IRON, LEAD, RIDGE, SLATE, STONE, TOWER, WHITE } from './measures'
import { bar, pole, slates } from './shapes'
import { corner, RUBBLE } from './stables'
import { shade } from './tones'

const { half: HALF, v: V, eaves: TOP, tip: TIP } = TOWER
const LOW = 4.05
/** Spots round the head of the arch, from one foot to the other, so far outside it. */
const round = (out: number, steps: number): [s: number, y: number][] => Array.from({ length: steps + 1 }, (_, i) => {
  const t = i / steps * Math.PI
  return [HALF - Math.cos(t) * (ARCH.half + out), ARCH.spring + Math.sin(t) * (ARCH.half + out)]
})

/** The side of the tower with the carriage arch, and the ring of cut stones round it. */
function archway({ k }: Work, W: Wall) {
  const steps = k.fine ? 18 : 10
  const line = round(0, steps)
  const [a, b] = [HALF - ARCH.half, HALF + ARCH.half]
  k.face(RUBBLE, W, 0, a, -0.6, ARCH.spring, 0, STONE)
  k.face(RUBBLE, W, b, W.length, -0.6, ARCH.spring, 0, STONE)
  const put = (s0: number, y0: number, s1: number, y1: number, top0: number, top1: number) => k.quad(RUBBLE, W.at(s1, y1), W.at(s0, y0), W.at(s0, top0), W.at(s1, top1), STONE, [[-s1, y1], [-s0, y0], [-s0, top0], [-s1, top1]])
  put(0, ARCH.spring, a, ARCH.spring, LOW, LOW)
  put(b, ARCH.spring, W.length, ARCH.spring, LOW, LOW)
  for (let i = 0; i < steps; i++) put(...line[i], ...line[i + 1], LOW, LOW)
  // the stones of the ring, each a little lighter or darker than the next, and a keystone that stands out
  const stones = k.fine ? 15 : 7
  const [near, far] = [round(0, stones), round(0.4, stones)]
  for (let i = 0; i < stones; i++) {
    const key = i === (stones - 1) / 2
    const [out, more] = key ? [0.1, 0.1] : [0.035, 0]
    const tone = shade(DRESSED, key ? 1.04 : 0.92 + (i * 5 % 4) * 0.035)
    const [[s0, y0], [s1, y1], [s2, y2], [s3, y3]] = [near[i], near[i + 1], far[i + 1], far[i]]
    const four: Point[] = [W.at(s1, y1, out), W.at(s0, y0, out), W.at(s3, y3 + more, out), W.at(s2, y2 + more, out)]
    k.quad('dressing', four[0], four[1], four[2], four[3], tone)
    const deep: Point[] = [W.at(s1, y1, -0.3), W.at(s0, y0, -0.3), W.at(s3, y3 + more, -0.05), W.at(s2, y2 + more, -0.05)]
    for (const [p, q] of [[1, 0], [2, 1], [3, 2], [0, 3]]) k.quad('dressing', four[p], four[q], deep[q], deep[p], shade(tone, 0.9))
  }
  for (const [s0, s1] of [[a - 0.4, a], [b, b + 0.4]]) for (let i = 0; i < 4; i++) { // and the jambs under it
    const long = i % 2 ? 0.14 : 0
    const high = ARCH.spring / 4
    k.block('dressing', W, s0 < HALF ? s0 - long + 0.08 : s0, s0 < HALF ? s1 : s1 + long - 0.08, i * high + 0.006, (i + 1) * high - 0.006, -0.3, 0.035, shade(DRESSED, 0.93 + (i * 3 % 4) * 0.03))
  }
}

/** The way through: its sides and its round ceiling, which the lamps reach. */
function passage({ k }: Work) {
  const [front, back] = [V + HALF - 0.28, V - HALF + 0.28]
  for (const side of [-1, 1]) {
    const W = side < 0 ? wall([-ARCH.half, back], [-ARCH.half, front]) : wall([ARCH.half, front], [ARCH.half, back])
    k.face(RUBBLE, W, 0, W.length, -0.3, ARCH.spring, 0, shade(STONE, 0.95))
  }
  const line = round(0, 12).map(([s, y]): [number, number] => [s - HALF, y])
  for (let i = 0; i < 12; i++) {
    const [[u0, y0], [u1, y1]] = [line[i], line[i + 1]]
    const way = (u: number, y: number): Point => [-u / ARCH.half, -(y - ARCH.spring) / ARCH.half, 0]
    k.quad('dressing', [u0, y0, front], [u0, y0, back], [u1, y1, back], [u1, y1, front], shade(DRESSED, 0.85), undefined, [way(u0, y0), way(u0, y0), way(u1, y1), way(u1, y1)])
  }
}

/** One face of the clock: strokes for the hours, and hands that say seven. */
function clock({ k }: Work, W: Wall) {
  const { y, radius: r } = CLOCK
  const sides = k.fine ? 36 : 18
  const at = (turn: number, far: number, out: number): Point => W.at(HALF - Math.sin(turn) * far, y + Math.cos(turn) * far, out)
  for (let i = 0; i < sides; i++) {
    const [a, b] = [i / sides * Math.PI * 2, (i + 1) / sides * Math.PI * 2]
    k.tri('dial', at(0, 0, 0.05), at(b, r, 0.05), at(a, r, 0.05), '#d8cdb0')
    for (const [r0, r1, o0, o1, tone] of [[r, r + 0.05, 0.05, 0.1, '#3a3a38'], [r + 0.05, r + 0.2, 0.1, 0.07, DRESSED], [r + 0.2, r + 0.2, 0.07, 0, shade(DRESSED, 0.8)]] as const) k.quad('dressing', at(a, r0, o0), at(b, r0, o0), at(b, r1, o1), at(a, r1, o1), tone)
  }
  const mark = (turn: number, from: number, to: number, w0: number, w1: number, out: number, tone = '#1c1d22') => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const spot = (far: number, aside: number) => W.at(HALF - (s * far + c * aside), y + c * far - s * aside, out)
    k.quad('dressing', spot(from, -w0), spot(from, w0), spot(to, w1), spot(to, -w1), tone)
  }
  for (let i = 0; i < 12; i++) mark(i * Math.PI / 6, r * (i % 3 ? 0.8 : 0.74), r * 0.94, i % 3 ? 0.018 : 0.032, i % 3 ? 0.018 : 0.032, 0.056)
  mark(0, -0.16, r * 0.84, 0.032, 0.014, 0.072)
  mark(Math.PI * 7 / 6, -0.12, r * 0.56, 0.045, 0.02, 0.064)
  for (let i = 0; i < 8; i++) k.tri('dressing', at(0, 0, 0.078), at((i + 1) * Math.PI / 4, 0.06, 0.078), at(i * Math.PI / 4, 0.06, 0.078), '#1c1d22')
}

/** Everything over the eaves of a side: its gable with three holes for doves, its coping, and its two slopes of slate. */
function head(work: Work, W: Wall) {
  const { k, random } = work
  const rise = TIP - TOP
  k.quad(RUBBLE, W.at(W.length, TOP), W.at(0, TOP), W.at(HALF, TIP), W.at(HALF, TIP), STONE, [[-W.length, TOP], [0, TOP], [-HALF, TIP], [-HALF, TIP]])
  for (const [s, y] of [[HALF - 0.34, 8.05], [HALF + 0.34, 8.05], [HALF, 8.62]]) {
    k.block('dressing', W, s - 0.17, s + 0.17, y - 0.1, y, -0.02, 0.1, DRESSED)
    k.face('iron', W, s - 0.1, s + 0.1, y, y + 0.27, 0.008, '#14110e')
  }
  const long = Math.hypot(HALF, rise)
  const [out, along]: [Spot, Spot] = [W.facing, W.way]
  const edge = HALF - 0.22
  for (const side of [-1, 1]) {
    // from the corner up to the tip: as wide as nothing at its foot, and back to the middle of the tower at its head
    const foot = W.at(HALF + side * HALF, TOP, -HALF)
    const up: Point = [-side * along[0] * HALF / long, rise / long, -side * along[1] * HALF / long]
    const right: Point = [side * out[0], 0, side * out[1]]
    slates(k, random, { foot, along: right, up, long, from: (t) => (side > 0 ? Math.min(edge, HALF * (1 - t)) : -edge), to: (t) => (side > 0 ? edge : Math.max(-edge, -HALF * (1 - t))) }, SLATE)
    const pieces = k.fine ? 4 : 1
    for (let i = 0; i < pieces; i++) {
      const point = (t: number): Point => { const [u, y, v] = W.at(HALF + side * (HALF + 0.05) * (1 - t), TOP + (rise + 0.05) * t, -0.1); return [u, y + 0.04, v] }
      bar(k, 'dressing', point(i / pieces + 0.002), point((i + 1) / pieces - 0.002), 0.34, 0.14, shade(DRESSED, 0.95 + (i % 3) * 0.03), [side * along[0] * rise, HALF, side * along[1] * rise])
    }
    k.block('dressing', W, HALF + side * (HALF - 0.1) - 0.18, HALF + side * (HALF - 0.1) + 0.18, TOP - 0.02, TOP + 0.34, -0.3, 0.1, DRESSED)
  }
  const [u, , v] = W.at(HALF, 0, -0.12)
  bar(k, 'dressing', [u, TIP + 0.04, v], [0, TIP + 0.04, V], 0.28, 0.12, RIDGE)
}

/** Louvres on eight sides under a swept cap of lead, and over it a gilt horse that turns with the wind. */
function cupola(work: Work) {
  const { k, to } = work
  const [y0, y1] = TOWER.louvres
  const sides = 8
  k.lathe('lead', 0, V, [[1.62, TIP - 0.72], [1.5, TIP - 0.5], [1.12, TIP + 0.12], [1.04, y0 - 0.06], [1.1, y0], [0.9, y0 + 0.02]], LEAD, sides)
  k.lathe('painted', 0, V, [[0.72, y0], [0.72, y1]], '#57544c', sides)
  const corners = Array.from({ length: sides + 1 }, (_, i): Spot => { const a = i / sides * Math.PI * 2; return [Math.sin(a) * 0.95, V + Math.cos(a) * 0.95] })
  for (let i = 0; i < sides; i++) {
    const W = wall(corners[i + 1], corners[i])
    const { length } = W
    for (const [a, b, c, d] of [[0, 0.09, y0, y1], [length - 0.09, length, y0, y1], [0.09, length - 0.09, y0, y0 + 0.12], [0.09, length - 0.09, y1 - 0.14, y1]]) k.block('painted', W, a, b, c, d, -0.08, 0, WHITE)
    const many = k.fine ? 8 : 4
    for (let n = 0; n < many; n++) {
      const y = y0 + 0.14 + n * (y1 - y0 - 0.3) / many
      const deep = (y1 - y0 - 0.3) / many
      k.quad('painted', W.at(length - 0.09, y, -0.015), W.at(0.09, y, -0.015), W.at(0.09, y + deep * 0.95, -0.12), W.at(length - 0.09, y + deep * 0.95, -0.12), WHITE)
      k.quad('painted', W.at(0.09, y, -0.015), W.at(length - 0.09, y, -0.015), W.at(length - 0.09, y, -0.12), W.at(0.09, y, -0.12), '#6f6c64')
    }
  }
  const cap: [number, number][] = [[0.9, y1 - 0.02], [1.16, y1], [1.16, y1 + 0.1], [1.08, y1 + 0.16], [1.02, y1 + 0.34], [0.86, y1 + 0.62], [0.62, y1 + 0.9], [0.38, y1 + 1.12], [0.2, y1 + 1.32], [0.11, y1 + 1.5], [0.07, TOWER.cap]]
  k.lathe('lead', 0, V, cap, LEAD, sides)
  if (k.fine) for (let i = 0; i < sides; i++) { // the rolls where two sheets of lead meet
    const a = i / sides * Math.PI * 2
    for (let n = 2; n + 1 < cap.length; n++) pole(k, 'lead', [Math.sin(a) * cap[n][0], cap[n][1], V + Math.cos(a) * cap[n][0]], [Math.sin(a) * cap[n + 1][0], cap[n + 1][1], V + Math.cos(a) * cap[n + 1][0]], 0.028, shade(LEAD, 1.1), 4)
  }
  k.lathe('gilt', 0, V, [[0, TOWER.cap - 0.05], [0.11, TOWER.cap + 0.03], [0.14, TOWER.cap + 0.13], [0.1, TOWER.cap + 0.23], [0.03, TOWER.cap + 0.28]], '#c9973a', 10)
  pole(k, 'iron', [0, TOWER.cap + 0.2, V], [0, TOWER.vane - 0.42, V], 0.028, IRON)
  const arms = TOWER.cap + 0.72
  for (const [p, q] of [[1, 0], [0, 1]]) pole(k, 'iron', [-p * 0.5, arms, V - q * 0.5], [p * 0.5, arms, V + q * 0.5], 0.016, IRON, 5)
  for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.lathe('gilt', p * 0.5, V + q * 0.5, [[0, arms - 0.05], [0.05, arms], [0, arms + 0.05]], '#c9973a', 6)
  const vane = new Skin()
  vane.place.makeScale(0.5, 0.5, 0.5).setPosition(0, -0.5, 0)
  horse(vane, POSES.walking, COATS.gilt, false)
  to.crowd(to.shape('vane', () => vane.shape()), [{ at: [0, TOWER.vane, V], turn: 1.15 }], { name: 'own vane', frame: 'building', finish: 'vane', casts: true })
}

/** The clock tower over the middle of the back range. */
export function tower(work: Work) {
  const { k } = work
  k.group = 'own tower'
  const corners: Spot[] = [[HALF, V + HALF], [-HALF, V + HALF], [-HALF, V - HALF], [HALF, V - HALF]]
  corners.forEach((from, i) => {
    const W = wall(from, corners[(i + 1) % 4])
    if (i % 2) k.face(RUBBLE, W, 0, W.length, 0, LOW, 0, STONE)
    else archway(work, W)
    k.face(RUBBLE, W, 0, W.length, LOW, TOP, 0, STONE)
    clock(work, W)
    head(work, W)
  })
  for (const [u, v] of corners) {
    const [p, q] = [Math.sign(u), Math.sign(v - V)] as const
    corner(work, [u, v], [p, q], 0, LOW - 0.1)
    corner(work, [u, v], [p, q], LOW + 0.1, TOP - 0.1)
  }
  for (const [y, out] of [[LOW - 0.1, 0.09], [TOP - 0.1, 0.11]]) k.sweep('dressing', corners, [[0, y], [out, y + 0.06], [out, y + 0.16], [0, y + 0.24]], DRESSED)
  passage(work)
  cupola(work)
}

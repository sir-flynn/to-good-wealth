import { Color, PlaneGeometry } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { alongLine } from '../../kit/land/rows'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { Faces } from '../../kit/building/Faces'
import { fromGeometry, type Shape } from '../../kit/shape'
import type { Work } from '../kind'
import { shoreAt, shoreLine } from './land'
import { bearing } from './measures'
import { clockwise, shell } from './skin'
import { block, type Kept, SHAPES } from './town'

/** Axes of its own for something that stands apart: `a` along its front, `b` back from it. Its front faces the yacht, turned by so many degrees. */
function plot([u, v]: Spot, turned = 0) {
  const t = Math.atan2(-v, -u) + turned * Math.PI / 180
  const [fu, fv] = [Math.cos(t), Math.sin(t)]
  const at = (a: number, b: number): Spot => [u - fv * a - fu * b, v + fu * a - fv * b]
  return { at, box: (a0: number, b0: number, a1: number, b1: number) => clockwise([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]), turn: Math.atan2(fu, fv) }
}
function solid({ k }: Work, finish: string, ring: readonly Spot[], y0: number, y1: number, colour: string, top = colour, topping = finish) {
  shell(k, finish, ring, [[0, y0], [0, y1]], colour)
  k.cap(topping, ring, y1, top)
}

export const BREAKWATER: readonly [Spot, Spot] = [bearing(298, 333), bearing(262, 553)]
const CLUB = bearing(309, 775)
const CASINO = bearing(324, 800)
const FRONT = [bearing(345, 840), bearing(339.5, 800), bearing(350, 905)]
const TWIN = bearing(359, 1900)
/** What the town leaves free. */
export const KEPT: Kept = [[CLUB, 105], [CASINO, 78], [bearing(324, 730), 40], ...FRONT.map((spot) => [spot, 74] as const), [TWIN, 50]]

/** The outer breakwater: plain pale concrete, high to the sea and low to the port, with a walk, lamps, and a slim harbour light at its free end. */
function breakwater(work: Work, beads: [number, number, number][]) {
  const { k, whole } = work
  const [[u0, v0], [u1, v1]] = BREAKWATER
  const long = Math.hypot(u1 - u0, v1 - v0)
  const [p, q] = [(u1 - u0) / long, (v1 - v0) / long]
  // `b` grows towards the yacht
  const sign = Math.sign(q * u0 - p * v0) || 1
  const at = (a: number, b: number): Spot => [u0 + p * a - q * b * -sign, v0 + q * a + p * b * -sign]
  const near = Math.hypot(...at(long / 2, 15)) < Math.hypot(...at(long / 2, -15)) ? 1 : -1
  const box = (a0: number, b0: number, a1: number, b1: number) => clockwise([at(a0, near * b0), at(a1, near * b0), at(a1, near * b1), at(a0, near * b1)])
  const PALE = '#b9b3a6'
  solid(work, 'concrete', box(0, -15, long, 15), -4.5, 3, PALE, '#aaa498')
  solid(work, 'concrete', box(3, 2, long, 14.2), 3, 6.1, PALE, '#b1ab9e')
  solid(work, 'concrete', box(3, 13.4, long, 14.6), 6.1, 7.1, '#c2bcaf')
  shell(k, 'concrete', box(-0.3, -15.3, long, 15.3), [[0, -1], [0, 0.9]], '#6e6c62')
  for (let a = 9; a < long; a += whole ? 11 : 22) solid(work, 'concrete', box(a, 14.9, a + 1.4, 15.9), 0.4, 5.6, '#a8a295')
  for (let a = 8; a < long; a += 15) {
    const [u, v] = at(a, near * 3.2)
    if (whole) k.lathe('iron', u, v, [[0.09, 6.1], [0.05, 10.4]], '#3a3d40', 4)
    beads.push([u, 10.6, v])
  }
  const [lu, lv] = at(8, near * 8)
  k.lathe('house', lu, lv, [[1.9, 6.1], [1.5, 6.9], [1.05, 7.2], [0.8, 14.2], [1.5, 14.5], [1.5, 14.8], [0.75, 14.9], [0.75, 16.2], [1, 16.3], [0, 17.2]], '#dedad0', whole ? 14 : 7)
  k.lathe('strip', lu, lv, [[0.82, 15], [0.82, 16.1]], '#e8fff0', 8)
  beads.push([lu, 15.6, lv])
  // the inner jetty opposite, lower and shorter
  const [ju, jv] = bearing(306, 560)
  const inner = plot([ju, jv], 62)
  solid(work, 'concrete', inner.box(-62, -6, 62, 6), -4.5, 2.6, PALE, '#aaa498')
  for (let a = -56; a < 60; a += 16) { const [u, v] = inner.at(a, 0); beads.push([u, 6, v]) }
}

/** The quay, found along the shore as it lies. */
function quays({ k, at }: Work) {
  for (const line of shoreLine(at, 258, 372)) alongLine(k, 'concrete', line.flat(), () => 0, { high: 2.4, foot: 4.4, thick: 16, step: 400, colour: '#a9a294' })
}

/** The yacht club: five long white decks that stand back one over another, like a ship at the quay. */
function club(work: Work) {
  const { k, at } = work
  const P = plot(CLUB, -14)
  const y = Math.max(2.4, at(...CLUB))
  for (let i = 0; i < 5; i++) {
    const [a0, a1, b0] = [-85 + i * 5, 85 - i * 9, i * 3.4]
    const foot = y + i * 4.7
    solid(work, 'rooms', P.box(a0 + 4, b0 + 4, a1 - 5, 30), foot, foot + 4.1, '#e0ff00', '#d8d4ca', 'painted')
    solid(work, 'house', P.box(a0, b0, a1, 31), foot + 2.9, foot + 4.75, '#e6e3da')
    k.cap('house', P.box(a0, b0, a1, 31), foot + 2.9, '#e6e3da')
    for (let a = a0 + 2; a < a1; a += 12) { const [u, v] = P.at(a, b0 + 1); k.lathe('house', u, v, [[0.22, foot], [0.22, foot + 4.1]], '#dcd8ce', 4) }
  }
  solid(work, 'concrete', P.box(-95, -8, 95, 34), -4, y, '#aaa498')
  const [mu, mv] = P.at(66, 16)
  k.lathe('house', mu, mv, [[0.5, y + 24], [0.12, y + 46]], '#e6e3da', 5)
}

/** The casino: a cream front with two small towers under copper caps, and palms before it. No larger than its neighbours. */
function casino(work: Work) {
  const { k, at, plant } = work
  const P = plot(CASINO, 6)
  const y = at(...CASINO) + 1
  const CREAM = '#dfd0ac'
  solid(work, 'stucco', P.box(-38, 0, 38, 34), y - 9, y + 17, CREAM, '#8f9a8c', 'seamed')
  solid(work, 'stucco', P.box(-15, -4, 15, 4), y - 9, y + 20, CREAM, '#8f9a8c', 'seamed')
  solid(work, 'stucco', P.box(-25, 10, 25, 30), y + 17, y + 23, CREAM, '#7b9384', 'seamed')
  for (const ring of [P.box(-38.8, -0.8, 38.8, 34.8), P.box(-15.8, -4.8, 15.8, 4)]) shell(k, 'painted', ring, [[0, y + 15.4], [0.7, y + 16], [0.7, y + 16.6], [0, y + 16.8]], '#e6dcc2')
  const face = (a0: number, a1: number, b: number, y0: number, y1: number, colour: string) => {
    const [p, q] = [P.at(a0, b), P.at(a1, b)]
    k.quad('strip', [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], colour)
    k.quad('strip', [q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], colour)
  }
  for (let i = 0; i < 11; i++) {
    const a = -35 + i * 7
    const b = Math.abs(a) < 15 ? -4.1 : -0.1
    face(a - 1.3, a + 1.3, b, y + 1, y + 7.4, '#b98a52')
    face(a - 1.1, a + 1.1, b, y + 9.6, y + 13.8, i % 3 ? '#5a4630' : '#a87c48')
  }
  for (const a of [-20, 20]) {
    const [u, v] = P.at(a, 3)
    solid(work, 'stucco', P.box(a - 4, -1, a + 4, 7), y + 16, y + 27, CREAM)
    shell(k, 'painted', P.box(a - 4.4, -1.4, a + 4.4, 7.4), [[0, y + 25.6], [0.6, y + 26.4], [0.6, y + 27], [0, y + 27.2]], '#e6dcc2')
    face(a - 1.4, a + 1.4, -1.1, y + 19, y + 24, '#8a6a42')
    k.lathe('seamed', u, v, [[4.9, y + 27], [4.5, y + 29.6], [3, y + 32], [1, y + 33.4], [0.9, y + 35], [0.1, y + 37.5]], '#7fa08e', 8)
  }
  plant('palm', Array.from({ length: 18 }, (_, i) => ({ at: P.at(-42 + (i % 9) * 10.5, -14 - Math.floor(i / 9) * 13), high: 10 + (i * 7 % 5) })), 1)
}

/** White blocks by the sea, the first of them on slim legs, and the twin glass tower high on the slope behind. */
function seafront(work: Work) {
  const { k, at, to } = work
  const P = plot(FRONT[0], 8)
  const y = Math.max(2.4, at(...FRONT[0]))
  for (let a = -58; a <= 58; a += 14.5) for (const b of [-7, 7]) { const [u, v] = P.at(a, b); k.lathe('house', u, v, [[0.7, y - 6], [0.7, y + 9]], '#e0ddd4', 6) }
  // three staggered volumes side by side, the middle one the highest
  const stands: Stand[] = ([[-42, -2, 40, 41], [0, 2, 46, 52], [43, -1, 39, 46]] as const).map(([a, b, long, high]) => { const [u, v] = P.at(a, b); return { at: [u, y + 9, v], turn: P.turn, size: [long, high, 17], colour: new Color('#ebe7dc') } })
  solid(work, 'concrete', P.box(-72, -22, 72, 20), -4, y, '#aaa498')
  for (const [i, size] of [[1, [64, 38, 17]], [2, [78, 46, 17]]] as const) stands.push(block((u, v) => Math.max(2.4, at(u, v)), FRONT[i], plot(FRONT[i], 5).turn, size, '#dedacf'))
  to.crowd(to.shape('town slab', SHAPES.slab), stands, { name: 'seafront', frame: 'building', finish: 'blocks' })
  const T = plot(TWIN, 20)
  const foot = at(...TWIN)
  solid(work, 'curtain', T.box(-21, -9, -1, 9), foot - 12, foot + 170, '#8aa2b0', '#8b8f8e')
  solid(work, 'curtain', T.box(1, -5, 21, 12), foot - 12, foot + 142, '#9ab0bb', '#8b8f8e')
}

/** A white motor yacht and a sailing boat, as they are seen half a mile off. They lie along u, ten metres long, and stand on the water. */
function craft(sail: boolean): Shape {
  const k = new Faces(() => 0.5)
  const ring = (half: number, back: number, fore: number): Spot[] => [[back, -half], [fore - 3.4, -half], [fore, 0], [fore - 3.4, half], [back, half]]
  shell(k, 'gloss', ring(1.25, -5, 5), [[-0.3, -0.2], [0, 1.1]], '#ffffff')
  k.cap('gloss', ring(1.25, -5, 5), 1.1, '#cdb791')
  shell(k, 'gloss', ring(0.85, -3, sail ? 1.6 : 2.6), [[0, 1.1], [-0.15, sail ? 1.5 : 2]], sail ? '#ffffff' : '#30363c')
  k.cap('gloss', ring(0.8, -3, sail ? 1.6 : 2.6), sail ? 1.5 : 2, '#ffffff')
  if (sail) k.box('gloss', [0.9, 1.1, -0.05], [1, 14, 0.05], '#dcdcd8')
  else {
    shell(k, 'gloss', ring(0.7, -3.4, 1.5), [[0, 2], [0, 2.12], [-0.2, 2.7]], '#ffffff')
    k.cap('gloss', ring(0.6, -3.2, 1.3), 2.7, '#ffffff')
  }
  return k.raise()[0].shape
}

/** A mainsail and a jib, filled a little by the wind. */
function sails(): Shape {
  const k = new Faces(() => 0.5)
  const sheet = (tack: readonly [number, number], clew: readonly [number, number], head: readonly [number, number], belly: number) => {
    const N = 5
    const at = (i: number, t: number) => {
      const [x, y] = [0, 1].map((n) => (tack[n] + (clew[n] - tack[n]) * t) * (1 - i / N) + head[n] * i / N)
      return [x, y, Math.sin(t * Math.PI) * belly * (1 - i / N)] as const
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) k.quad('canvas', at(i, j / 4), at(i, (j + 1) / 4), at(i + 1, (j + 1) / 4), at(i + 1, j / 4), '#e6e2d6')
  }
  sheet([0.85, 2.2], [-4, 2.3], [0.9, 13.8], 0.7)
  sheet([4.7, 1.4], [0.9, 2], [1.1, 12.6], 0.8)
  return k.raise()[0].shape
}

/** What lies in the harbour, stern to the quay and along the breakwater, and a day boat at anchor further out. */
function boats({ to, at, whole }: Work, beads: [number, number, number][]) {
  const random = chance(1956)
  const [motor, sailing]: [Stand[], Stand[]] = [[], []]
  const put = ([u, v]: Spot, turn: number, size: number, sail: boolean) => (sail ? sailing : motor).push({ at: [u, 0, v], turn, size, colour: new Color(random() < 0.1 ? '#3b4a63' : '#e6e4de') })
  for (let b = 262; b < 318; b += whole ? 0.75 : 1.7) {
    const r = shoreAt(at, b)
    if (!Number.isFinite(r) || r < 700) continue
    const size = 1.6 + random() * 2.6
    const [u, v] = bearing(b, r - 16 - size * 5)
    if (b > 302 && b < 316) continue
    put([u, v], -Math.atan2(-v, -u), size, random() < 0.45)
    if (whole && random() < 0.6) put(bearing(b + 0.3, r - 90 - random() * 60), -Math.atan2(-v, -u) + 1.5, 1.3 + random(), random() < 0.6)
    if (random() < 0.3) beads.push([u, 4.5, v])
  }
  put(bearing(200, 140), 0.9, 0.9, false)
  // and sails on the open sea, a good way off
  const under: Stand[] = [[168, 620, 1.5], [186, 900, 1.9], [143, 760, 1.3], [95, 1100, 2]].map(([b, r, size]) => {
    const [u, v] = bearing(b, r)
    return { at: [u, 0, v], turn: b, size }
  })
  to.crowd(to.shape('sailing boat', () => craft(true)), under, { name: 'boats under sail', frame: 'building', finish: 'gloss' })
  to.crowd(to.shape('sails', sails), under, { name: 'sails', frame: 'building', finish: 'canvas' })
  to.crowd(to.shape('motor yacht', () => craft(false)), motor, { name: 'boats in the harbour', frame: 'building', finish: 'gloss' })
  to.crowd(to.shape('sailing boat', () => craft(true)), sailing, { name: 'masts in the harbour', frame: 'building', finish: 'gloss' })
}

export function shore(work: Work, beads: [number, number, number][]) {
  work.k.group = 'the shore'
  breakwater(work, beads)
  quays(work)
  club(work)
  casino(work)
  seafront(work)
  boats(work, beads)
}

/** Lamps that are seen from far off. */
export function light({ to }: Work, beads: readonly [number, number, number][]) {
  to.crowd(to.shape('bead', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), beads.map((at) => ({ at })), { name: 'lamps ashore', frame: 'building', finish: 'bead' })
}

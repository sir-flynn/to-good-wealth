import type { Point, Spot } from '../../kit/building/Faces'

import { alongLine } from '../../kit/land/rows'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { oval, rect } from '../curves'
import { tourer } from './car'
import { borders, paths, tubs } from './borders'
import type { House } from './casements'
import { Clay } from './clay'
import { climbers } from './climbers'
import { drape } from './drape'

import { BRICK, COPING, FLAGS, GAP, GREEN, LAWN, RANGE, SWEEP, TERRACE, WING, YEW } from './measures'
import { grounds, YARD } from './grounds'
import { labrador, seated, standing } from './people'

/** The trainer's car before the front door, and where the trainer stands by the rail. */
const [CAR, TRAINER]: Spot[] = [[5.6, -10.2], [20.4, 37.6]]

/** Pale flags before the house, held by a low brick wall with a stone top, and two lamps where it opens to the lawn. */
function terrace(k: House, { lamps, detail }: Work) {
  const { from, to, front, high } = TERRACE
  k.group = 'own terrace'
  k.cap('flags', rect(from, 1.2, to, front), high, FLAGS)
  const low = (a: Spot, b: Spot) => {
    const [u0, u1, v0, v1] = [Math.min(a[0], b[0]) - 0.17, Math.max(a[0], b[0]) + 0.17, Math.min(a[1], b[1]) - 0.17, Math.max(a[1], b[1]) + 0.17]
    k.box('bricks', [u0, -0.5, v0], [u1, high + 0.45, v1], BRICK)
    k.box('flags', [u0 - 0.06, high + 0.45, v0 - 0.06], [u1 + 0.06, high + 0.53, v1 + 0.06], COPING, '')
  }
  low([from, front], [-1.9, front])
  low([1.9, front], [to, front])
  low([from, 5.2], [from, front])
  low([to, 4.6], [to, front])
  for (const u of [-1.9, 1.9]) {
    k.box('bricks', [u - 0.26, -0.5, front - 0.26], [u + 0.26, high + 0.72, front + 0.26], BRICK)
    k.box('flags', [u - 0.33, high + 0.72, front - 0.33], [u + 0.33, high + 0.82, front + 0.33], COPING, '')
    k.lathe('iron', u, front, [[0.11, high + 0.82], [0.1, high + 0.9], [0.035, high + 1.02], [0.03, high + 2.02], [0.07, high + 2.08], [0.09, high + 2.16]], GREEN, detail.mouldings ? 9 : 6)
    lamps.push({ u, y: high + 2.34, v: front, round: true })
  }
  k.box('flags', [-1.6, -0.3, front - 0.1], [1.6, high * 0.52, front + 0.5], COPING)
}

/** The lawn in its stripes, and clipped yew about it. */
function lawn(k: House, work: Work) {
  const { at, detail, flowers, whole } = work
  const { from, to, back, front } = LAWN
  drape(work, 'lawn', 'lawn', [10, 8], (s, t) => ({ u: from + 0.5 + (to - from - 1) * s, v: back + 0.1 + (front - back - 0.5) * t }), '#ffffff', 0.1)
  k.group = 'own hedges'
  const rows: { line: Spot[]; high: number; thick: number }[] = [
    { line: [[from, GAP.at], [GAP.middle - GAP.half - 1, GAP.at]], high: 0.8, thick: 0.75 }, { line: [[GAP.middle + GAP.half + 1, GAP.at], [to, GAP.at]], high: 0.8, thick: 0.75 },
    { line: [[from, 12.4], [from, GAP.at]], high: 1.3, thick: 0.85 }, { line: [[to, 19], [to, GAP.at]], high: 0.8, thick: 0.75 },
  ]
  for (const side of [-1, 1]) rows.push({ line: [[GAP.middle + side * (GAP.half + 0.5) - 0.5, GAP.at], [GAP.middle + side * (GAP.half + 0.5) + 0.5, GAP.at]], high: 1.35, thick: 1 })
  for (const { line, high, thick } of rows) alongLine(k, 'hedge', line.flat(), at, { high, thick, colour: YEW, step: 3 })
  if (!whole) return
  const random = chance(7)
  const tufts: Parameters<Work['flowers']>[0][number][] = []
  for (const { line: [a, b], high, thick } of rows) { // the clipped edges are never quite straight
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let i = 0; i < long * (detail.corners ? 11 : 7); i++) {
      const [t, side] = [random(), random() < 0.5 ? -1 : 1]
      const [p, q] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const [u, v] = [a[0] + p * t * long - q * side * thick * 0.47, a[1] + q * t * long + p * side * thick * 0.47]
      tufts.push({ at: [u, v], y: at(u, v) + high - 0.06 - random() * 0.05, size: 0.16 + random() * 0.14, colour: ['#3f5c33', '#34502c', '#4c6a3b'][i % 3] })
    }
  }
  flowers(tufts, 'hedge')
}

/** Breakfast under a parasol, two deckchairs, and those who look up as the horses come. */
function morning(k: House, { to, at, detail }: Work) {
  const y = TERRACE.high
  const [u, v] = [10.6, 8.9]
  const fine = detail.mouldings
  k.group = 'own breakfast'
  const sides = fine ? 20 : 12
  k.lathe('canvas', u, v, [[0.66, y + 0.42], [0.63, y + 0.7], [0.62, y + 0.74], [0, y + 0.745]], '#e6e1d4', sides)
  k.lathe('boards', u, v, [[0.05, y], [0.03, y + 2.5]], '#8a6a48', 6)
  const ribs = 8
  for (let i = 0; i < ribs; i++) { // green and white by turns, scalloped at the rim, and seen from beneath too
    const spot = (a: number, r: number, h: number): Point => [u + Math.sin(a) * r, h, v + Math.cos(a) * r]
    const [a, b] = [i / ribs * Math.PI * 2, (i + 1) / ribs * Math.PI * 2]
    const colour = i % 2 ? '#e4e0d2' : '#48715a'
    const [p, q, m, n] = [spot(a, 1.45, y + 2.02), spot(b, 1.45, y + 2.02), spot(b, 0.75, y + 2.36), spot(a, 0.75, y + 2.36)]
    k.quad('canvas', p, q, m, n, colour)
    k.tri('canvas', n, m, [u, y + 2.52, v], colour)
    k.quad('canvas', spot(a, 1.46, y + 1.86), spot(b, 1.46, y + 1.86), q, p, colour)
  }
  const c = new Clay()
  // cups, a pot, toast in its rack, and a jug of flowers
  const some = detail.shadows !== false
  if (some) for (const [x, z] of [[-0.34, 0.16], [0.36, -0.1], [0.05, -0.38]]) c.skin([{ at: [u + x, y + 0.76, v + z], wide: 0.085, high: 0.085 }, { at: [u + x, y + 0.77, v + z], wide: 0.09, high: 0.09 }], '#f0ece0', 9).skin([{ at: [u + x, y + 0.77, v + z], wide: 0.03, high: 0.03 }, { at: [u + x, y + 0.84, v + z], wide: 0.045, high: 0.045 }], '#c8d3cf', 8)
  c.ball([u - 0.12, y + 0.84, v - 0.12], [0.1, 0.09, 0.1], '#58708a', 9).limbOf([u - 0.04, y + 0.83, v - 0.12], [u + 0.07, y + 0.9, v - 0.12], 0.02, 0.012, '#58708a', 5)
  c.skin([{ at: [u + 0.18, y + 0.75, v + 0.2], wide: 0.045, high: 0.045 }, { at: [u + 0.18, y + 0.89, v + 0.2], wide: 0.038, high: 0.038 }], '#e9e4d6', 8)
  for (let i = 0; i < (some ? 9 : 2); i++) c.ball([u + 0.18 + Math.sin(i * 2.4) * 0.07, y + 0.95 + (i % 3) * 0.035, v + 0.2 + Math.cos(i * 2.4) * 0.07], [0.035, 0.03, 0.035], ['#e48f9d', '#f0dcc0', '#d9788a'][i % 3], 5)
  const chair = (a: number, far: number) => { // bent wood, turned to the table or away from it
    const [cu, cv, turn] = [u + Math.sin(a) * far, v + Math.cos(a) * far, a + Math.PI]
    const on = (x: number, h: number, z: number): Point => [cu + x * Math.cos(turn) + z * Math.sin(turn), y + h, cv + z * Math.cos(turn) - x * Math.sin(turn)]
    for (const [x, z] of [[-0.19, 0.19], [0.19, 0.19]]) c.limbOf(on(x, 0, z), on(x, 0.45, z), 0.016, 0.018, '#e2ded0', 5)
    for (const x of [-0.19, 0.19]) c.limbOf(on(x, 0, -0.2), on(x, 0.92, -0.26), 0.016, 0.016, '#e2ded0', 5)
    for (const h of [0.62, 0.76, 0.9]) c.limbOf(on(-0.19, h, -0.235), on(0.19, h, -0.235), 0.014, 0.014, '#e2ded0', 5)
    c.sheet([on(-0.21, 0.46, 0.21), on(0.21, 0.46, 0.21), on(0.21, 0.46, -0.21), on(-0.21, 0.46, -0.21)], '#e2ded0').sheet([on(-0.21, 0.43, 0.21), on(0.21, 0.43, 0.21), on(0.21, 0.46, 0.21), on(-0.21, 0.46, 0.21)], '#d5d0c1')
  }
  chair(Math.PI - 0.5, 0.92)
  chair(-Math.PI / 2 - 0.3, 1)
  if (some) chair(Math.PI / 2 + 0.35, 1.05)
  for (const [du, dv, turn, stripe] of [[12.9, 7, 0.25, '#3f6f8c'], [7.4, 9.2, -0.1, '#b0524a']] as const) { // deckchairs
    const on = (x: number, h: number, z: number): Point => [du + x * Math.cos(turn) + z * Math.sin(turn), y + h, dv + z * Math.cos(turn) - x * Math.sin(turn)]
    for (const x of [-0.3, 0.3]) c.limbOf(on(x, 0, 0.55), on(x, 0.95, -0.55), 0.02, 0.02, '#9a7449', 5).limbOf(on(x, 0, -0.45), on(x, 0.42, 0.5), 0.02, 0.02, '#9a7449', 5)
    c.limbOf(on(-0.3, 0.42, 0.5), on(0.3, 0.42, 0.5), 0.018, 0.018, '#9a7449', 5).limbOf(on(-0.3, 0.95, -0.55), on(0.3, 0.95, -0.55), 0.018, 0.018, '#9a7449', 5)
    const sag: Spot[] = [[0.42, 0.5], [0.27, 0.28], [0.22, 0.05], [0.34, -0.2], [0.63, -0.4], [0.95, -0.55]]
    for (let i = 0; i < 7; i++) for (let n = 1; n < sag.length; n++) {
      const [x0, x1] = [-0.27 + i * 0.54 / 7, -0.27 + (i + 1) * 0.54 / 7]
      c.sheet([on(x0, sag[n - 1][0], sag[n - 1][1]), on(x1, sag[n - 1][0], sag[n - 1][1]), on(x1, sag[n][0], sag[n][1]), on(x0, sag[n][0], sag[n][1])], i % 2 ? '#e8e2d2' : stripe)
    }
  }
  const about = { frame: 'building', finish: 'skin', casts: true, receives: true } as const
  to.add(c.build(), { ...about, name: 'own table things' })
  const put = (name: string, shape: Parameters<typeof to.add>[0], [pu, py, pv]: Point, turn: number) => to.crowd(to.shape(name, () => shape), [{ at: [pu, py, pv], turn }], { ...about, name: `who ${name}` })
  const a = Math.PI - 0.5
  put('at breakfast', seated({ coat: '#8fa3b0', legs: '#4b5366', hair: '#7a5a3c' }), [u + Math.sin(a) * 0.9, y, v + Math.cos(a) * 0.9], -0.25)
  put('with a mug', standing('mug', { coat: '#5b6a48', legs: '#39435a', hair: '#4a3527', boots: '#3d4a36' }), [GAP.middle + 4.3, at(GAP.middle + 4.3, GAP.at), GAP.at - 0.1], -0.25)
  put('labrador', labrador(), [GAP.middle + 3.3, at(GAP.middle + 3.3, GAP.at), GAP.at + 0.1], -0.35)
  if (some) put('trainer', standing('glasses', { coat: '#7b6a4c', legs: '#5d5746', hair: '#8d8a86', boots: '#3a2a1c' }), [TRAINER[0], at(...TRAINER), TRAINER[1]], -0.9)
  const { paint, rest } = tourer()
  const stand = [{ at: [CAR[0], at(...CAR) + 0.02, CAR[1]] as const, turn: -1.9 }]
  to.crowd(to.shape('tourer', () => paint), stand, { ...about, finish: 'paint', name: 'own car' })
  to.crowd(to.shape('tourer fittings', () => rest), stand, { ...about, name: 'own car fittings' })
}

/** The gravel before the front door, and the chalk track that comes to it over the hill, with grass between its ruts. */
const TRACK: readonly Spot[] = [...oval([5, -46], 26, 36.4, 0, 145, 7), [4, -130]]
function drive(k: House, work: Work) {
  const { lamps, at, plant, detail } = work
  const { middle: [mu, mv], wide, deep } = SWEEP
  drape(work, 'sweep', 'gravel', [5, 40], (s, t) => {
    const [a, r] = [t * Math.PI * 2, s + 0.001]
    return { u: mu + Math.cos(a) * wide * r, v: mv + Math.sin(a) * deep * r, there: s > 0.95 ? 0 : 1 }
  }, '#b9aa8b', 0.11)
  const spot = (t: number): Spot => { // a smooth line through the corners above
    const x = t * (TRACK.length - 1)
    const i = Math.min(TRACK.length - 2, Math.floor(x))
    const [p, a, b, q] = [-1, 0, 1, 2].map((n) => TRACK[Math.max(0, Math.min(TRACK.length - 1, i + n))])
    const f = x - i
    return [0, 1].map((n) => 0.5 * (2 * a[n] + (b[n] - p[n]) * f + (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * f * f + (3 * a[n] - p[n] - 3 * b[n] + q[n]) * f ** 3)) as unknown as Spot
  }
  for (const rut of [-0.78, 0.78]) drape(work, 'track', 'gravel', [4, detail.shadows ? 64 : 30], (s, t) => {
    const [a, b] = [spot(Math.max(0, t - 0.004)), spot(Math.min(1, t + 0.004))]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const by = rut + (s - 0.5) * 1.25
    const [u, v] = spot(t)
    return { u: u + (b[1] - a[1]) / long * by, v: v - (b[0] - a[0]) / long * by, there: s < 0.1 || s > 0.9 ? 0 : 1 }
  }, '#bdb297', 0.11)
  // the way across to the stables
  drape(work, 'track', 'gravel', [2, 24], (s, t) => {
    const u = -9 + (YARD.u + 3.5 + 9) * t
    return { u, v: -11.5 + 3 * t + 6 * Math.sin(t * Math.PI) * -0.4 - (s - 0.5) * -2.6, there: 1 }
  }, '#b3a587', 0.1)
  plant('laurel', [[-8.6, 1.5], [-7.4, 1.1], [7.4, 1.3], [8.6, 1.7]].map(([u, high]) => ({ at: [u, WING.back - 0.9] as Spot, high, wide: 0.85 })), 2)
  // old yews, clipped as they have been for eighty years: two cones of three tiers by the door, and balls and a bird along the gravel
  k.group = 'own yews'
  const round = k.fine ? 16 : 8
  const yew = (u: number, v: number, profile: [r: number, y: number][]) => k.lathe('hedge', u, v, profile.map(([r, y]): [number, number] => [r, y + at(u, v)]), YEW, round)
  const dome = (r: number, y: number, high = r): [number, number][] => [[r * 0.88, y], [r, y + high * 0.45], [r * 0.9, y + high * 0.95], [r * 0.62, y + high * 1.35], [r * 0.25, y + high * 1.55]]
  for (const u of [-5.3, 3.5]) yew(u, RANGE.back - 2, [[0.1, 0], [0.84, 0.1], [0.88, 0.6], [0.72, 0.84], [0.3, 0.9], [0.62, 1.04], [0.64, 1.36], [0.5, 1.56], [0.2, 1.62], [0.42, 1.74], [0.4, 2], [0.2, 2.26], [0, 2.36]])
  for (const [u, v] of [[-11.6, -9], [-10, -14.6], [-3.4, -17.6], [4.4, -17.6]]) yew(u, v, [[0.95, 0], [1, 0.9], [0.86, 1], [0.34, 1.02], ...dome(0.56, 1.06), [0, 1.98]])
  // steps of stone to get up on a horse from, worn in the middle
  k.group = 'own mounting block'
  for (const [n, y] of [0.28, 0.54, 0.8].entries()) k.box('flags', [-7.6 + n * 0.36, -0.2, -7.5], [-5.9, y, -6.7], ['#b5a98f', '#bdb197', '#c5b99e'][n])
  const c = new Clay()
  // what has been left at the door: two pairs of boots, a basket
  for (const [u, v] of [[-2.05, -5.1], [-2.2, -5.05], [-2.42, -5.2], [-2.56, -5.12]]) c.limbOf([u, 0.14, v], [u + 0.01, 0.5, v], 0.05, 0.062, '#3a4a34', 7).ball([u, 0.18, v - 0.09], [0.045, 0.04, 0.1], '#3a4a34', 6)
  c.skin([{ at: [0.1, 0.16, -5.2], wide: 0.16, high: 0.13 }, { at: [0.1, 0.36, -5.2], wide: 0.2, high: 0.16 }], '#a58452', 10)
  work.to.add(c.build(), { name: 'own things at the door', frame: 'building', finish: 'skin', casts: true, receives: true })
  k.group = 'own drive lamps'
  for (const [u, v] of [[9.4, -6.6], [22.6, -19.6]]) {
    const y = at(u, v)
    k.lathe('iron', u, v, [[0.13, y - 0.2], [0.11, y + 0.25], [0.045, y + 0.4], [0.035, y + 2.5], [0.09, y + 2.62]], GREEN, 7)
    lamps.push({ u, y: y + 2.8, v, round: true })
  }
}

export function garden(k: House, work: Work) {
  terrace(k, work)
  lawn(k, work)
  borders(work)
  paths(work)
  tubs(k, work)
  climbers(work)
  grounds(k, work)
  morning(k, work)
  drive(k, work)
}

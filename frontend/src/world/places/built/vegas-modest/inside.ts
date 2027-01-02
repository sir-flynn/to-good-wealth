import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { put, WALNUT } from './house'
import { BAND, band, BEHIND, CEILING, CHEEK, edge, FLOOR, LEDGE, PIERS, PODIUM, POOL, ROOF, ROOMS, SUITE, TERRACE, UNDER } from './measures'

// What is seen through the glass, and right through the house: walls that stop short of the ceiling and of each other, so that the sky and the
// lights of the plain stand between them. And all the lamps.

const [WARM, HONEY, WATER] = ['#ffc487', '#ffb063', '#ffbf80']
const [LIME, OAK, LINEN] = ['#d9b58b', '#9a7350', '#ded3bf']

/** The light of every room and of whatever shines out of it. */
export function light(baker: Baker) {
  const [l, r] = [BAND.u[0] + CHEEK, BAND.u[1] - CHEEK]
  const upper = { low: [l - 0.02, FLOOR - 0.03, BAND.back + BEHIND - 0.1], high: [r + 0.02, CEILING + 0.02, 1.9] } as const
  const ground = { low: [ROOMS.u[0] - 0.1, PODIUM - 0.02, ROOMS.back - 0.1], high: [ROOMS.u[1] + 0.1, UNDER, ROOMS.front + 0.1] } as const
  const top = { low: [SUITE.solid - 0.02, SUITE.y[1] - 0.02, SUITE.back + 0.02], high: [SUITE.u[1] - 0.48, SUITE.y[2] + 0.01, SUITE.roof] } as const
  baker.room({ ...upper, fill: WARM, strength: 0.1, open: [0.5, 0.5] })
  baker.room({ ...ground, fill: WARM, strength: 0.09, open: [0.4, 0.4] })
  baker.room({ ...top, fill: WARM, strength: 0.1, open: [0.5, 0.6] })
  baker.room({ low: [-14.8, -0.5, -12.7], high: [14.8, UNDER, 3.6], open: [0.45, 0.8] }) // all that lies under the band

  for (const u of [-12.3, -5, -1, 3.4, 8.2, 12]) baker.lamp({ from: [u, 7.7, -6], colour: WARM, power: 2.1, soft: 1.2, ...upper })
  baker.lamp({ from: [-7.4, 7.85, -9.4], to: [12.8, 7.85, -9.4], colour: WARM, power: 7, soft: 0.5, ...upper }) // over the walls of lime, from a slot
  baker.lamp({ from: [-7.9, 7.6, -7], to: [-7.9, 7.6, -2], colour: HONEY, power: 2, soft: 0.4, ...upper })
  baker.lamp({ from: [-11, 7.6, -7], to: [-11, 7.6, -2], colour: HONEY, power: 2, soft: 0.4, ...upper })
  for (const u of [-5.6, -2, 5.2, 8.6]) baker.lamp({ from: [u, 3.9, -6.5], colour: WARM, power: 2, soft: 1.2, ...ground })
  baker.lamp({ from: [-7, 4, -9.6], to: [9.4, 4, -9.6], colour: WARM, power: 6, soft: 0.5, ...ground })
  baker.lamp({ from: [-0.6, 11.5, -6.5], to: [3.8, 11.5, -6.5], colour: WARM, power: 4, soft: 1.2, ...top })
  baker.lamp({ from: [-2, 11.6, -10.6], to: [4, 11.6, -10.6], colour: HONEY, power: 1.6, soft: 0.4, ...top })

  // out of the rooms: along the cedar over the water, over the ledge, and over the roof
  baker.lamp({ from: [-7.6, 3.1, -2.2], to: [10, 3.1, -2.2], colour: WARM, power: 9, soft: 1.8, low: [-14.8, 0.2, -2.45], high: [14.8, UNDER, 5] })
  baker.lamp({ from: [-12, 7.4, -0.9], to: [12, 7.4, -0.9], colour: WARM, power: 8, soft: 2, low: [-14.3, FLOOR - 0.03, -2.5], high: [14.3, CEILING + 0.02, 3.5] })
  baker.lamp({ from: [-2.4, 10.8, -3.2], to: [4.4, 10.8, -3.2], colour: WARM, power: 5, soft: 1.5, low: [-7, ROOF - 0.1, -3.35], high: [7, 11.9, 3.5] })
  // lamps in the floor at the feet of the piers, which graze their stones
  for (const { u: [a, b], v: [, v], top: high } of PIERS) {
    baker.lamp({ from: [(a + b) / 2, PODIUM + 0.1, v + 0.45], colour: HONEY, power: 3, soft: 0.18, low: [a - 0.1, PODIUM - 0.1, v - 0.1], high: [b + 0.1, Math.min(high, UNDER), v + 1.6] })
    baker.lamp({ from: [a - 0.4, PODIUM + 0.1, v - 2.4], to: [a - 0.4, PODIUM + 0.1, v - 0.4], colour: HONEY, power: 3, soft: 0.2, low: [a - 1.6, PODIUM - 0.1, v - 6], high: [a + 0.1, UNDER, v + 0.1] })
    baker.lamp({ from: [b + 0.4, PODIUM + 0.1, v - 2.4], to: [b + 0.4, PODIUM + 0.1, v - 0.4], colour: HONEY, power: 3, soft: 0.2, low: [b - 0.1, PODIUM - 0.1, v - 6], high: [b + 1.6, UNDER, v + 0.1] })
  }
  // what the water throws up under the boards
  baker.lamp({ from: [POOL.u[0] + 1, 1.2, 1.4], to: [POOL.u[1] - 1, 1.2, 1.4], colour: WATER, power: 7, soft: 1.6, low: [-14.8, 2, -2.45], high: [14.8, UNDER, 4] })
  baker.lamp({ from: [-12.6, 3.9, -3], colour: WARM, power: 0.5, soft: 1, low: [-14.8, 0.2, -12.6], high: [-10.2, UNDER, 4] })
  baker.lamp({ from: [13, 3.9, -4], colour: WARM, power: 1.3, soft: 1, low: [11.9, 0.2, -12.6], high: [14.8, UNDER, 4] })
  // the strip under the lip of the terrace
  baker.lamp({ from: [TERRACE.u[0] + 0.2, TERRACE.y - 0.1, TERRACE.v[1] + 0.12], to: [TERRACE.u[1] - 0.2, TERRACE.y - 0.1, TERRACE.v[1] + 0.12], colour: WARM, power: 1.2, soft: 0.1, low: [TERRACE.u[0] - 1, -0.6, TERRACE.v[1] - 0.05], high: [TERRACE.u[1] + 1, TERRACE.y - 0.04, TERRACE.v[1] + 2] })
}

/** A seat of blocks and cushions with its back to -v, or to +v if it is `turned`. */
function sofa(k: Kit, [u, v]: readonly [number, number], y: number, wide: number, deep: number, colour: string, pale: string, turned = false) {
  const at = (a: number, b: number): readonly [number, number] => (turned ? [v + deep - b, v + deep - a] : [v + a, v + b])
  put(k, 'cloth', [u, u + wide], [y + 0.1, y + 0.34], at(0, deep), colour)
  put(k, 'cloth', [u, u + wide], [y + 0.34, y + 0.7], at(0, 0.24), colour)
  for (const side of [u, u + wide - 0.2]) put(k, 'cloth', [side, side + 0.2], [y + 0.3, y + 0.54], at(0, deep), colour)
  const n = Math.max(1, Math.round((wide - 0.4) / 1))
  const each = (wide - 0.4) / n
  for (let i = 0; i < n; i++) {
    const a = u + 0.2 + each * i
    put(k, 'cloth', [a + 0.02, a + each - 0.02], [y + 0.34, y + 0.46], at(0.24, deep + 0.03), pale)
    put(k, 'cloth', [a + 0.04, a + each - 0.04], [y + 0.46, y + 0.8], at(0.22, 0.4), pale)
  }
}
function table(k: Kit, [u0, u1]: readonly [number, number], [v0, v1]: readonly [number, number], y: number, high: number, colour: string) {
  put(k, 'walnut', [u0, u1], [y + high - 0.06, y + high], [v0, v1], colour)
  for (const u of [u0 + 0.05, u1 - 0.1]) for (const v of [v0 + 0.05, v1 - 0.1]) put(k, 'bronze', [u, u + 0.05], [y, y + high - 0.06], [v, v + 0.05], '#2b2724', 'b')
}
/** A lamp with a drum for a shade, on a stem, or on a wire from the ceiling. */
function drum(k: Kit, u: number, v: number, foot: number, y: number, r = 0.2, colour = '#ffdcae') {
  k.lathe('bronze', u, v, foot < y ? [[0.13, foot], [0.13, foot + 0.02], [0.015, foot + 0.03], [0.015, y]] : [[0.006, y], [0.006, foot]], '#3a322b', 5)
  k.lathe('lamp', u, v, [[r * 0.9, y], [r, y], [r * 0.8, y + r * 1.5], [0, y + r * 1.5]], colour, 9)
}
/** A bed with its head towards -v, or towards +v if it is `turned`. */
function bed(k: Kit, [u0, u1]: readonly [number, number], [v0, v1]: readonly [number, number], y: number, turned = false) {
  const at = (a: number, b: number): readonly [number, number] => (turned ? [v1 - b, v1 - a] : [v0 + a, v0 + b])
  const long = v1 - v0
  put(k, 'walnut', [u0, u1], [y + 0.1, y + 0.3], [v0, v1], WALNUT)
  put(k, 'cloth', [u0 + 0.05, u1 - 0.05], [y + 0.3, y + 0.56], at(0.1, long - 0.05), '#e9e1d2')
  put(k, 'cloth', [u0 + 0.02, u1 - 0.02], [y + 0.54, y + 0.61], at(0.95, long - 0.02), '#b9835c')
  const half = (u1 - u0) / 2
  for (const u of [u0 + 0.12, u0 + half + 0.06]) put(k, 'cloth', [u, u + half - 0.18], [y + 0.56, y + 0.76], at(0.14, 0.56), '#f0e9dc')
}
function chair(k: Kit, u: number, v: number, y: number, way: 1 | -1, colour: string) {
  put(k, 'cloth', [u - 0.24, u + 0.24], [y + 0.42, y + 0.48], [v - 0.24, v + 0.24], colour)
  put(k, 'cloth', [u - 0.24, u + 0.24], [y + 0.48, y + 0.84], way > 0 ? [v + 0.2, v + 0.25] : [v - 0.25, v - 0.2], colour)
  for (const a of [-0.2, 0.17]) for (const b of [-0.2, 0.17]) put(k, 'bronze', [u + a, u + a + 0.03], [y, y + 0.42], [v + b, v + b + 0.03], '#2b2724', 'bt')
}

export function rooms({ detail: { mouldings: fine } }: Work, { k }: Baker) {
  k.group = 'own rooms'
  // ground floor: a long table and a kitchen on the left of the middle pier, a place to sit on its right
  const { u: [l, r], front, back } = ROOMS
  const g = PODIUM + 0.012
  k.quad('slabs', [l, g, front], [r, g, front], [r, g, back], [l, g, back], '#c9b79b')
  for (const [a, b] of [[-7.6, -2.8], [4.4, 9.4]] as const) put(k, 'lime', [a, b], [g, 3.45], [-10.3, -10.05], LIME)
  put(k, 'walnut', [-7.3, -4.9], [g, 2.9], [-10.05, -9.5], WALNUT)
  put(k, 'concrete', [-6.9, -3.6], [g, 1.72], [-8.3, -7.4], '#8d8376')
  table(k, [-4.9, 0.3], [-5.5, -4.4], g, 0.75, '#6d4a33')
  for (let i = 0; i < 5; i++) for (const way of [1, -1] as const) chair(k, -4.3 + i * 1, way > 0 ? -4 : -5.9, g, way, '#b58a63')
  for (const u of [-3.7, -2.3, -0.9]) drum(k, u, -4.95, 4.1, 2.75, 0.19)
  put(k, 'cloth', [4, 9], [g, g + 0.03], [-9, -4.6], '#b0785a')
  sofa(k, [4.6, -9], g, 3.9, 1, '#6e6257', '#81756a')
  sofa(k, [3.3, -6.9], g, 1, 1, '#a5663f', '#b57a50')
  table(k, [5.3, 7.5], [-7, -5.9], g, 0.34, WALNUT)
  drum(k, 9.5, -8.7, g, g + 1.5, 0.24)
  put(k, 'cloth', [5.5, 8.3], [1.9, 3.1], [-10.05, -10], '#c96f3c') // a picture of our own: a red hill under a pale sun
  put(k, 'cloth', [5.5, 8.3], [1.9, 2.35], [-10, -9.98], '#6b3a3c')
  k.quad('cloth', [7.1, 2.5, -9.97], [7.6, 2.5, -9.97], [7.6, 2.95, -9.97], [7.1, 2.95, -9.97], '#f0d3a0')

  // upper floor: a desk over the desert, the long room, and a bed at the right end
  const f = FLOOR + 0.012
  const [a, b, c, d, e] = band(LEDGE + 0.03, BEHIND + 0.03, CHEEK)
  const at = ([u, v]: readonly [number, number]): Point => [u, f, v]
  const m: Point = [d[0], f, a[1]]
  k.quad('cedar', at(e), at(d), m, at(a), OAK)
  k.quad('cedar', at(d), at(c), at(b), m, OAK)
  for (const [from, to] of [[-1.9, 3.3], [8.3, 12.9]] as const) put(k, 'lime', [from, to], [f, 7.25], [-10.1, -9.85], LIME)
  for (const u of [BAND.u[0] + CHEEK + 0.01, BAND.u[1] - CHEEK - 0.01]) { // the ends are limed as well
    const [p, q] = u < 0 ? [edge(u) - LEDGE, BAND.back + BEHIND] : [BAND.back + BEHIND, edge(u) - LEDGE]
    k.quad('lime', [u, f, p], [u, f, q], [u, CEILING - 0.03, q], [u, CEILING - 0.03, p], LIME)
  }
  put(k, 'walnut', [-6.2, -5.95], [f, CEILING - 0.03], [-11, -4.2], WALNUT)
  put(k, 'walnut', [6.7, 6.95], [f, CEILING - 0.03], [-11, -3.6], WALNUT)
  table(k, [-13.6, -11.4], [-7.4, -6.5], f, 0.74, '#6d4a33')
  chair(k, -12.5, -6.1, f, 1, '#3f4a4c')
  put(k, 'cloth', [-3.9, 1.5], [f, f + 0.03], [-8.9, -4.6], '#c2a888')
  sofa(k, [-3.5, -8.6], f, 5, 1.05, LINEN, '#ebe2d0')
  sofa(k, [-5.2, -5.9], f, 1, 1, '#9c5f3c', '#ad7048')
  sofa(k, [2.2, -5.9], f, 1, 1, '#9c5f3c', '#ad7048')
  table(k, [-2.2, 0.4], [-6.7, -5.7], f, 0.32, WALNUT)
  drum(k, 2.2, -8.4, f, f + 1.55, 0.27)
  put(k, 'cloth', [-0.9, 2.3], [f + 0.95, f + 2.2], [-9.85, -9.8], '#e8dcc6')
  put(k, 'cloth', [-0.7, 0.8], [f + 1.1, f + 2.05], [-9.8, -9.785], '#8a4a35')
  put(k, 'cloth', [0.8, 2.1], [f + 1.1, f + 1.6], [-9.8, -9.785], '#37474c')
  bed(k, [9.2, 11.4], [-9.8, -7.5], f)
  put(k, 'cloth', [8.9, 11.7], [f, f + 1.15], [-9.84, -9.72], '#8d7258')
  for (const u of [8.65, 11.95]) {
    put(k, 'walnut', [u - 0.24, u + 0.24], [f, f + 0.45], [-9.8, -9.35], WALNUT)
    drum(k, u, -9.58, f + 0.45, f + 0.75, 0.14)
  }
  sofa(k, [7.6, -5], f, 1, 0.95, '#6e6257', '#81756a')

  // the suite: one bed, a lamp, and the sky on two sides
  const s = SUITE.y[1] + 0.012
  const { solid, u: [, right], glass, back: behind } = SUITE
  k.quad('cedar', [solid, s, SUITE.floor], [right - 0.5, s, SUITE.floor], [right - 0.5, s, behind], [solid, s, behind], OAK)
  for (const u of [solid + 0.01, right - 0.51]) {
    const [p, q] = u < 0 ? [glass, behind] : [behind, glass]
    k.quad('lime', [u, s, p], [u, s, q], [u, 11.85, q], [u, 11.85, p], LIME)
  }
  put(k, 'walnut', [-0.9, 2.9], [s, s + 0.72], [-6.2, -6.05], WALNUT)
  bed(k, [-0.2, 2.2], [-8.6, -6.2], s, true) // whoever wakes there looks out over the plain
  drum(k, 2.6, -6.5, s, s + 1.25, 0.18)
  drum(k, -0.6, -6.5, s, s + 1.25, 0.18)
  put(k, 'cloth', [-2.3, 4.2], [s, s + 0.03], [-10.9, -6.5], '#c2a888')
  sofa(k, [3.1, -10.6], s, 1, 0.95, '#9c5f3c', '#ad7048', true)
  for (const from of [-2.85, 4.1]) for (let n = 0; n < 5; n++) put(k, 'cloth', [from + n * 0.13, from + n * 0.13 + 0.13], [s, 11.8], [-11.55, -11.45 + (n % 2) * 0.09], '#e2d8c6', 'bt') // curtains drawn aside
  const hung = (out: number, [low, high]: readonly [number, number], [from, to]: readonly [number, number], colour: string) => put(k, 'cloth', [right - 0.5 - out, right - 0.5], [low, high], [from, to], colour)
  hung(0.05, [10.1, 11.3], [-8.3, -6.5], '#efe6d6') // a picture on the long wall, of a dark mesa over a lake
  hung(0.06, [10.25, 11.15], [-8.15, -7.4], '#7c3f33')
  hung(0.06, [10.25, 10.65], [-7.4, -6.65], '#3d4d55')
  if (fine) for (const [x, y, z, w] of [[-4.2, PODIUM + 0.76, -4.95, 0.16], [-1.2, PODIUM + 0.76, -4.9, 0.2], [6.2, PODIUM + 0.35, -6.4, 0.2], [-1, FLOOR + 0.33, -6.2, 0.22]] as const) k.lathe('cloth', x, z, [[w * 0.4, y], [w, y + 0.09], [w * 0.9, y + 0.1], [0, y + 0.03]], '#e6dccb', 10) // bowls
}

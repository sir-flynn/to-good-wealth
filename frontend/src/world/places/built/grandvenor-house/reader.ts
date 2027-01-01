import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { facing, limb, lump } from './draw'
import type { Light } from './lamps'
import { IRON, READER } from './measures'

/** Somebody reads under the pines: a deep garden chair with a rug, a lamp on a stand beside it, and a dog asleep. All of it turned to face the house. */
export function reader(work: Work): Light {
  const { k, at } = work
  const [cu, cv] = READER
  const y = at(cu, cv)
  const TURN = 0.14
  const [c, s] = [Math.cos(TURN), Math.sin(TURN)]
  /** From the chair's own axes, in which it faces z. */
  const P = (x: number, up: number, z: number): Point => [cu + x * c + z * s, y + up, cv - x * s + z * c]
  const beam = (a: Point, b: Point, wide: number, colour: string) => limb(k, 'painted', a, b, wide, wide, colour, 5)
  const [TEAK, CUSHION] = ['#9a7a58', '#d8cfb8']
  const sides = k.fine ? 14 : 6
  for (const x of [-0.42, 0.42]) {
    beam(P(x, 0, 0.42), P(x, 0.64, 0.4), 0.034, TEAK)
    beam(P(x, 0, -0.36), P(x, 1.12, -0.56), 0.036, TEAK)
    beam(P(x * 1.1, 0.64, 0.5), P(x * 1.1, 0.67, -0.48), 0.045, TEAK)
    beam(P(x, 0.3, 0.42), P(x, 0.25, -0.4), 0.03, TEAK)
  }
  for (let i = 0; i < 7; i++) beam(P(-0.4, 0.45 + i * 0.1, -0.41 - i * 0.026), P(0.4, 0.45 + i * 0.1, -0.41 - i * 0.026), 0.026, TEAK)
  beam(P(-0.42, 1.13, -0.56), P(0.42, 1.13, -0.56), 0.036, TEAK)
  beam(P(-0.42, 0.3, 0.42), P(0.42, 0.3, 0.42), 0.03, TEAK)
  lump(k, 'canvas', P(0, 0.38, 0.02), [0.4, 0.1, 0.44], CUSHION, TURN, sides)
  lump(k, 'canvas', P(0, 0.76, -0.35), [0.36, 0.34, 0.11], CUSHION, TURN, sides)

  // who sits in it
  const [COAT, SKIN, HAIR, TWEED, STRAW] = ['#3e5668', '#d6a482', '#6a4a34', '#5b5346', '#cdb684']
  const RUG = ['#7d3a36', '#5d4a3a', '#33503f']
  limb(k, 'canvas', P(0, 0.48, -0.1), P(0, 1, -0.2), 0.17, 0.165, COAT, sides)
  lump(k, 'canvas', P(0, 1.0, -0.2), [0.215, 0.12, 0.135], COAT, TURN, sides)
  limb(k, 'canvas', P(0, 1.06, -0.18), P(0, 1.2, -0.15), 0.06, 0.055, SKIN, 8)
  lump(k, 'canvas', P(0, 1.3, -0.12), [0.092, 0.122, 0.105], SKIN, TURN, sides)
  lump(k, 'canvas', P(0, 1.335, -0.155), [0.104, 0.112, 0.108], HAIR, TURN, sides)
  lump(k, 'canvas', P(0, 1.27, -0.24), [0.06, 0.07, 0.05], HAIR, TURN, 8)
  const [hu, hv] = spot(P(0, 0, -0.13)) // a straw hat
  k.lathe('canvas', hu, hv, [[0.215, y + 1.365], [0.215, y + 1.375], [0.118, y + 1.395], [0.112, y + 1.47], [0.085, y + 1.5], [0, y + 1.505]], STRAW, sides + 4)
  k.lathe('canvas', hu, hv, [[0, y + 1.364], [0.215, y + 1.364]], '#9c8a62', sides + 4)
  k.lathe('canvas', hu, hv, [[0.121, y + 1.394], [0.117, y + 1.425]], '#2e4a5c', sides + 4)
  for (const x of [-1, 1]) {
    limb(k, 'canvas', P(x * 0.2, 1.0, -0.2), P(x * 0.29, 0.76, 0.02), 0.058, 0.05, COAT, 7)
    limb(k, 'canvas', P(x * 0.29, 0.76, 0.02), P(x * 0.11, 0.8, 0.27), 0.05, 0.036, COAT, 7)
    lump(k, 'canvas', P(x * 0.1, 0.8, 0.29), [0.036, 0.03, 0.045], SKIN, TURN, 6)
    limb(k, 'canvas', P(x * 0.1, 0.52, -0.06), P(x * 0.12, 0.54, 0.4), 0.09, 0.075, TWEED, 8)
    limb(k, 'canvas', P(x * 0.12, 0.52, 0.42), P(x * 0.11, 0.08, 0.54), 0.07, 0.05, TWEED, 8)
    lump(k, 'canvas', P(x * 0.12, 0.05, 0.62), [0.045, 0.045, 0.12], '#2c2420', TURN, 7)
  }
  // a checked rug over the knees, which falls before the shins
  const fall = [[0.53, -0.1], [0.635, 0.06], [0.64, 0.3], [0.6, 0.47], [0.47, 0.55], [0.3, 0.58], [0.17, 0.6]] as const
  for (let i = 0; i + 1 < fall.length; i++) for (let j = 0; j < 8; j++) {
    const at_ = (n: number, m: number): Point => {
      const side = (m - 4) / 4
      return P(side * 0.3, fall[n][0] - Math.abs(side) ** 3 * (n < 4 ? 0.1 : 0.02), fall[n][1] + Math.cos(m * 1.9) * 0.014 * n)
    }
    const tone = (i % 2 ? 1 : 0) + (j % 2 ? 1 : 0)
    const face = [at_(i + 1, j), at_(i + 1, j + 1), at_(i, j + 1), at_(i, j)] as const
    k.quad('canvas', ...face, RUG[tone])
  }
  // the book, open, its pages towards whoever reads
  for (const x of [-1, 1]) {
    const page = (out: number) => [P(0, 0.79 - out, 0.25 + out), P(x * 0.18, 0.825 - out, 0.24 + out), P(x * 0.18, 1, 0.38 + out), P(0, 0.965, 0.39 + out)] as const
    const to = P(0, 1, -1)
    const back: Point = [to[0] - cu, to[1] - y, to[2] - cv]
    facing(k, 'canvas', page(0), '#f2ead4', back)
    facing(k, 'canvas', page(0.022), '#7c3b34', [-back[0], -back[1], -back[2]])
  }

  // a small table with a cup, and the lamp on its stand
  k.lathe('painted', ...spot(P(-0.78, 0, 0.1)), [[0.16, y], [0.03, y + 0.04], [0.03, y + 0.5], [0.24, y + 0.52], [0.24, y + 0.555], [0, y + 0.556]], TEAK, sides)
  k.lathe('gloss', ...spot(P(-0.72, 0, 0.14)), [[0.03, y + 0.556], [0.045, y + 0.62], [0.04, y + 0.615], [0, y + 0.58]], '#e9e4d6', 8)
  const [lu, lv] = spot(P(0.5, 0, -1.05))
  k.lathe('iron', lu, lv, [[0.17, y], [0.17, y + 0.03], [0.022, y + 0.05], [0.018, y + 1.62]], IRON, sides)
  k.lathe('glow', lu, lv, [[0.31, y + 1.43], [0.2, y + 1.88]], '#e9b877', k.fine ? 18 : 10)

  // the dog, curled up in a ring with its nose on its tail
  const D = (x: number, up: number, z: number) => P(-0.5 + x, up, 1.16 + z)
  const [GOLD, PALE, EARS] = ['#b88f58', '#cdaa76', '#94693a']
  const ring = (t: number, r: number, up: number) => D(Math.sin(t) * r, up, Math.cos(t) * r)
  const [along, about] = k.fine ? [16, 12] : [9, 8]
  /** Its body, one smooth curve from its haunches round its back to its shoulders. */
  const skin = (n: number, m: number): { p: Point; n: Point } => {
    const [t, c] = [n / along, m / about * Math.PI * 2]
    const turn = -1.3 - t * 3.9
    const fat = 0.14 * Math.sin(Math.min(1, t * 4 + 0.02) * Math.PI / 2) * Math.sin(Math.min(1, (1 - t) * 4 + 0.02) * Math.PI / 2) * (1 + 0.16 * Math.cos(t * 9))
    const [out, up] = [Math.cos(c), Math.sin(c)]
    const [p, q, o] = [ring(turn, 0.23 + out * fat, 0.125 + up * fat), ring(turn, 1 + out, up), ring(turn, 1, 0)]
    return { p, n: [q[0] - o[0], q[1] - o[1], q[2] - o[2]] }
  }
  for (let i = 0; i < along; i++) for (let j = 0; j < about; j++) {
    const four = [skin(i, j), skin(i + 1, j), skin(i + 1, j + 1), skin(i, j + 1)]
    const order = [1, 0, 3, 2]
    const [e, f] = [0, 2].map((n) => [0, 1, 2].map((d) => four[order[n ? 3 : 1]].p[d] - four[order[0]].p[d]))
    const way = four[0].n
    const right = (e[1] * f[2] - e[2] * f[1]) * way[0] + (e[2] * f[0] - e[0] * f[2]) * way[1] + (e[0] * f[1] - e[1] * f[0]) * way[2] > 0
    const [p, q, r, s_] = (right ? order : [0, 1, 2, 3]).map((n) => four[n])
    k.quad('canvas', p.p, q.p, r.p, s_.p, GOLD, undefined, [p.n, q.n, r.n, s_.n])
  }
  lump(k, 'canvas', ring(-1.2, 0.2, 0.09), [0.1, 0.085, 0.14], PALE, TURN, 8)
  for (let i = 0; i < 5; i++) lump(k, 'canvas', ring(-1.05 + i * 0.3, 0.27 - i * 0.02, 0.05), [0.05 - i * 0.004, 0.045, 0.07], PALE, TURN - i * 0.3, 7) // its tail
  lump(k, 'canvas', D(0.17, 0.15, 0.14), [0.1, 0.085, 0.105], GOLD, TURN, sides)
  lump(k, 'canvas', D(0.1, 0.12, 0.23), [0.052, 0.045, 0.08], PALE, TURN - 0.6, 8)
  lump(k, 'canvas', D(0.062, 0.127, 0.292), [0.02, 0.018, 0.016], '#1d1815', TURN, 6)
  lump(k, 'canvas', D(0.25, 0.14, 0.17), [0.03, 0.075, 0.055], EARS, TURN + 0.4, 8)
  lump(k, 'canvas', D(0.13, 0.17, 0.07), [0.055, 0.06, 0.03], EARS, TURN + 0.4, 8)
  return { at: [lu, y + 1.66, lv], reach: 5.5 }
}
const spot = ([u, , v]: Point) => [u, v] as const

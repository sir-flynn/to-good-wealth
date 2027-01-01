import type { Point } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { onMound } from './grounds'
import { Mason, tone } from './mason'
import { from, MOUND, onLook, WALL_U } from './measures'

type Arm = readonly [elbow: Point, hand: Point]
interface Somebody { skirt: string; shirt: string; skin?: string; hair?: 'bun' | 'short' | 'hat' | 'scarf'; cloth?: string; /** In trousers, with a pack on the back. */ traveller?: string; arms: readonly [left: Arm, right: Arm]; tall?: number; fine: boolean }
const HANGING: readonly [Arm, Arm] = [[[-0.27, 1.13, 0], [-0.24, 0.87, 0.08]], [[0.27, 1.13, 0], [0.24, 0.87, 0.08]]]

/** Somebody 1.7 metres tall who looks towards v: a long wrapped skirt or trousers, a shirt, and hair, hat or scarf. */
function somebody(m: Mason, { skirt, shirt, skin = '#9a6a48', hair = 'short', cloth = '#c8a24a', traveller, arms, tall = 1, fine }: Somebody) {
  const sides = fine ? 14 : 8
  const ring = (finish: string, rows: readonly (readonly [y: number, wide: number, deep: number, v?: number])[], paint: string, fold = 0) => m.net(finish, rows.length, sides, (i, j) => {
    const a = j / sides * 6.283
    const [y, wide, deep, v = 0] = rows[i]
    const r = 1 + fold * Math.sin(a * 5 + i * 0.4) * (1 - i / rows.length)
    return [Math.sin(a) * wide * r, y, v + Math.cos(a) * deep * r]
  }, (i, j) => tone(paint, 1 + fold * 2.4 * Math.sin(j / sides * 6.283 * 5 + i * 0.4)), { loop: true })
  m.put([0, 0, 0], 0, tall, () => {
    if (traveller) for (const side of [-1, 1]) {
      m.limb('woven', [[side * 0.1, 0.93, 0], [side * 0.11, 0.5, 0.02], [side * 0.115, 0.1, -0.01]], [0.105, 0.078, 0.07], skirt, fine ? 9 : 6)
      m.limb('woven', [[side * 0.115, 0.05, -0.08], [side * 0.12, 0.05, 0.16]], [[0.05, 0.05], [0.045, 0.035]], '#4b4038', 6)
    } else {
      ring('woven', [[0.07, 0.19, 0.16], [0.09, 0.2, 0.165], [0.45, 0.175, 0.15], [0.8, 0.18, 0.135], [0.98, 0.155, 0.115], [1.04, 0.15, 0.11]], skirt, 0.05)
      for (const side of [-1, 1]) m.limb('woven', [[side * 0.08, 0.03, -0.04], [side * 0.09, 0.035, 0.2]], [[0.045, 0.03]], skin, 6)
    }
    ring('woven', [[0.84, 0.196, 0.15], [0.98, 0.165, 0.12], [1.16, 0.18, 0.122], [1.32, 0.215, 0.12], [1.415, 0.195, 0.1], [1.46, 0.105, 0.075], [1.47, 0.055, 0.055]], shirt, 0.02)
    arms.forEach(([elbow, hand], i) => {
      const side = i ? 1 : -1
      const shoulder: Point = [side * 0.175, 1.385, 0]
      const on = (a: Point, b: Point, t: number): Point => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as unknown as Point
      // the sleeve rounds the shoulder, hangs a little loose, and ends over the elbow; the arm goes on inside it
      m.limb('woven', [[side * 0.11, 1.4, 0], shoulder, on(shoulder, elbow, 0.45), on(shoulder, elbow, 0.86)], [[0.05, 0.045], 0.062, 0.058, 0.06], shirt, fine ? 9 : 5)
      m.limb('woven', [on(shoulder, elbow, 0.7), elbow, on(elbow, hand, 0.5), hand], [0.042, 0.041, 0.036, 0.026], skin, fine ? 8 : 5)
      m.limb('woven', [hand, [hand[0], hand[1] - 0.05, hand[2] + 0.05]], [[0.034, 0.025], [0.02, 0.02]], skin, 6)
    })
    m.limb('woven', [[0, 1.44, 0], [0, 1.55, 0.005]], [0.052, 0.048], skin, 7)
    m.limb('woven', [[0, 1.52, 0.03], [0, 1.56, 0.02], [0, 1.63, 0.012], [0, 1.7, 0], [0, 1.735, 0]], [[0.045, 0.045], [0.066, 0.075], [0.078, 0.092], [0.066, 0.078], [0.03, 0.035]], skin, fine ? 12 : 8)
    if (hair === 'hat') m.lathe('woven', 0, 0, [[0.235, 1.655], [0.24, 1.665], [0.12, 1.755], [0.02, 1.82], [0, 1.825]], '#c9ab6e', fine ? 16 : 9)
    else if (hair === 'scarf') {
      m.limb('woven', [[0, 1.56, -0.035], [0, 1.64, -0.018], [0, 1.72, -0.012], [0, 1.77, -0.01]], [[0.08, 0.075], [0.094, 0.1], [0.082, 0.09], [0.035, 0.04]], cloth, 12)
      ring('woven', [[1.36, 0.19, 0.12, -0.01], [1.45, 0.14, 0.105, -0.01], [1.54, 0.085, 0.08, -0.02]], cloth, 0.05)
    } else {
      m.limb('woven', [[0, 1.575, -0.045], [0, 1.65, -0.024], [0, 1.715, -0.006], [0, 1.755, 0]], [[0.066, 0.055], [0.086, 0.088], [0.08, 0.09], [0.038, 0.05]], '#1c1512', fine ? 12 : 8)
      if (hair === 'bun') m.limb('woven', [[0, 1.62, -0.1], [0, 1.68, -0.125], [0, 1.72, -0.1]], [0.03, 0.055, 0.03], '#1c1512', 8)
    }
    if (!traveller) return
    // a pack: squarish, with a flap over its top, a pocket, and a mat rolled up under it
    const face = (rows: readonly (readonly [y: number, wide: number, deep: number, v: number])[], paint: string) => m.net('woven', rows.length, 12, (i, j) => {
      const a = (j + 0.5) / 12 * 6.283
      const [y, wide, deep, v] = rows[i]
      const by = 1 / (Math.abs(Math.sin(a)) ** 3.4 + Math.abs(Math.cos(a)) ** 3.4) ** (1 / 3.4)
      return [Math.sin(a) * wide * by, y, v + Math.cos(a) * deep * by]
    }, paint, { loop: true })
    face([[0.97, 0.02, 0.02, -0.19], [0.97, 0.13, 0.07, -0.19], [1.06, 0.145, 0.085, -0.2], [1.3, 0.14, 0.08, -0.2], [1.36, 0.125, 0.07, -0.19]], traveller)
    face([[1.31, 0.148, 0.09, -0.2], [1.37, 0.14, 0.085, -0.195], [1.42, 0.1, 0.055, -0.18], [1.425, 0.01, 0.01, -0.18]], '#4d3a2b')
    face([[1.02, 0.02, 0.02, -0.28], [1.03, 0.095, 0.03, -0.28], [1.17, 0.09, 0.03, -0.28], [1.19, 0.01, 0.01, -0.27]], '#6c4731')
    m.limb('woven', [[-0.17, 0.93, -0.2], [0.17, 0.93, -0.2]], [0.052], '#566066', 9)
    for (const side of [-1, 1]) m.limb('woven', [[side * 0.11, 1.4, -0.12], [side * 0.12, 1.42, 0.03], [side * 0.13, 1.2, 0.13], [side * 0.12, 1, 0.02]], [[0.022, 0.012]], '#3a332c', 5)
  })
}

/** A parasol of oiled paper on a thin stem, as the guides of Bagan carry, leaning on a shoulder. */
function parasol(m: Mason, foot: Point, lean: Point, fine: boolean) {
  const top: Point = [foot[0] + lean[0], foot[1] + lean[1], foot[2] + lean[2]]
  m.limb('woven', [foot, top], [0.011], '#6b4a30', 5)
  const ribs = fine ? 24 : 12
  const long = Math.hypot(...lean)
  const way = lean.map((each) => each / long)
  // two directions across the stem
  const side = [way[1], -way[0], 0].map((each) => each / Math.hypot(way[0], way[1]))
  const other = [way[1] * side[2] - way[2] * side[1], way[2] * side[0] - way[0] * side[2], way[0] * side[1] - way[1] * side[0]]
  const on = (r: number, down: number, a: number): Point => [0, 1, 2].map((k) => top[k] - way[k] * down + side[k] * Math.cos(a) * r + other[k] * Math.sin(a) * r) as unknown as Point
  const rows = [[0.62, 0.235], [0.6, 0.222], [0.36, 0.1], [0.06, -0.015], [0.015, -0.05]] as const
  for (const under of [false, true]) m.net('woven', rows.length, ribs, (i, j) => on(rows[i][0] * (j % 2 ? 1 : 0.985), rows[i][1] + (under ? 0.012 : 0), (under ? 1 : -1) * j / ribs * 6.283), (i, j) => tone(i === 1 ? '#7a2b18' : '#c8702c', (under ? 0.6 : 1) * (j % 2 ? 1 : 0.86)), { loop: true })
}

/** The guide with the parasol and two who have come a long way, at the top of the mound with the sun coming up on their right. */
function watchers(work: Work) {
  const m = new Mason()
  m.group = 'people on the mound'
  const fine = work.whole || Boolean(work.detail.shadows)
  const [mu, mv] = MOUND.middle
  const way = Math.atan2(-mu, mv)
  const at = (right: number, on: number, turn: number, draw: () => void) => {
    const [u, v] = onLook(right, on)
    m.put([u, onMound(work, u, v), v], Math.PI - way + turn, 1, draw)
  }
  at(-2.7, 2.5, -0.35, () => { // the guide, a little aside, letting them look first
    somebody(m, { skirt: '#59342c', shirt: '#d8cdb8', hair: 'short', tall: 0.97, arms: [[[-0.3, 1.16, 0.06], [-0.16, 1.18, 0.24]], HANGING[1]], fine })
    parasol(m, [-0.16, 1.06, 0.24], [-0.14, 1.02, -0.2], fine)
  })
  at(1.8, 3.3, 0.12, () => somebody(m, { skirt: '#4c5058', shirt: '#5f7c86', skin: '#c39072', hair: 'hat', traveller: '#7d5138', arms: [HANGING[0], [[0.3, 1.15, 0.1], [0.1, 1.28, 0.27]]], fine }))
  at(2.75, 2.9, 0.3, () => {
    somebody(m, { skirt: '#6f5238', shirt: '#b9a88e', skin: '#8a5c40', hair: 'scarf', cloth: '#94504a', tall: 0.95, arms: [[[-0.27, 1.14, 0.03], [-0.13, 1.05, 0.22]], [[0.27, 1.13, 0], [0.25, 0.88, 0.1]]], fine })
    m.limb('woven', [[0.25, 0.84, 0.1], [0.25, 0.82, 0.26]], [0.026, 0.034], '#2b2b2d', 8) // the torch, still lit
  })
  m.setDown(work.to)
  const [u, v] = onLook(2.52, 3.16)
  const light: Stand[] = [{ at: [u, onMound(work, u, v) + 0.78, v], size: 0.16 }]
  work.to.crowd(work.to.shape('spot of light', dot), light, { name: 'torch', frame: 'building', finish: 'glow' })
}
const dot = () => {
  const m = new Mason()
  m.net('x', 2, 2, (i, j) => [j * 2 - 1, i * 2 - 1, 0], '#ffffff')
  return m.shape()
}

/** A wheel with its spokes, standing in the plane of u. */
function wheel(m: Mason, [u, y, v]: Point, r: number, spokes: number, thick: number, colour: string, spoke: string, fine: boolean) {
  const n = fine ? 20 : 12
  m.net('woven', 5, n, (i, j) => {
    const [a, b] = [j / n * 6.283, i / 4 * 6.283]
    const at = r + Math.cos(b) * thick
    return [u + Math.cos(a) * at, y + Math.sin(a) * at, v - Math.sin(b) * thick]
  }, colour, { loop: true })
  for (let k = 0; k < spokes; k++) {
    const a = k / spokes * 6.283
    m.limb('woven', [[u, y, v], [u + Math.cos(a) * r, y + Math.sin(a) * r, v]], [thick * 0.55], spoke, 4)
  }
  m.limb('woven', [[u, y, v - thick * 2], [u, y, v + thick * 2]], [thick * 1.8], colour, 7)
}

/** A white ox with its hump, walking towards u. */
function ox(m: Mason, [u, y, v]: Point, step: number, fine: boolean) {
  const sides = fine ? 11 : 7
  const white = '#d6ccba'
  m.put([u, y, v], 0, 1, () => {
    m.limb('woven', [[-1.02, 1.12, 0], [-0.85, 1.12, 0], [-0.35, 1.02, 0], [0.25, 1.02, 0], [0.62, 1.1, 0], [0.84, 1.2, 0]], [[0.1, 0.12], [0.27, 0.32], [0.32, 0.36], [0.31, 0.37], [0.25, 0.33], [0.15, 0.22]], white, sides)
    m.limb('woven', [[0.2, 1.3, 0], [0.42, 1.5, 0], [0.62, 1.42, 0]], [[0.1, 0.08], [0.13, 0.17], [0.09, 0.1]], white, sides)
    m.limb('woven', [[0.72, 1.18, 0], [1.02, 1.34, 0], [1.2, 1.38, 0]], [[0.13, 0.22], [0.11, 0.15], [0.1, 0.12]], white, sides)
    m.limb('woven', [[1.14, 1.42, 0], [1.28, 1.36, 0], [1.52, 1.16, 0], [1.6, 1.08, 0]], [[0.1, 0.11], [0.11, 0.12], [0.075, 0.08], [0.06, 0.05]], white, sides)
    m.limb('woven', [[0.75, 0.95, 0], [1.0, 1.1, 0]], [[0.02, 0.12], [0.02, 0.1]], '#c4b8a4', 5) // the dewlap
    for (const side of [-1, 1]) {
      m.limb('woven', [[1.2, 1.48, side * 0.06], [1.2, 1.64, side * 0.17], [1.24, 1.82, side * 0.16]], [0.032, 0.026, 0.008], '#4a4038', 5)
      m.limb('woven', [[1.17, 1.42, side * 0.1], [1.12, 1.38, side * 0.27]], [[0.05, 0.02], [0.02, 0.01]], white, 5)
      const [f, b] = [side * step * 0.2, -side * step * 0.2]
      m.limb('woven', [[0.58, 0.95, side * 0.17], [0.6 + f * 0.5, 0.5, side * 0.16], [0.58 + f, 0, side * 0.16]], [0.12, 0.068, 0.05], white, 6)
      m.limb('woven', [[-0.78, 1.02, side * 0.18], [-0.7 + b * 0.5, 0.56, side * 0.17], [-0.84 + b, 0, side * 0.17]], [0.16, 0.075, 0.05], white, 6)
    }
    m.limb('woven', [[-1.05, 1.2, 0], [-1.13, 0.85, 0.02], [-1.1, 0.55, 0.03]], [0.03, 0.022, 0.05], '#a79a86', 4)
  })
}

/** An ox cart on the track under the wall, with hay on it and its driver in a hat. */
function cart(work: Work) {
  const m = new Mason()
  m.group = 'ox cart'
  const fine = work.whole
  const [u, v] = [64, 100.4]
  m.put([u, work.at(u, v) + 0.03, v], Math.PI + 0.12, 1.1, () => {
    ox(m, [2.5, 0, -0.58], 1, fine)
    ox(m, [2.4, 0, 0.58], -1, fine)
    const wood = '#6d5138'
    m.limb('woven', [[3.15, 1.38, -1.1], [3.15, 1.44, 0], [3.15, 1.38, 1.1]], [0.055], wood, 5)
    m.limb('woven', [[3.15, 1.38, 0], [1.2, 0.95, 0], [-1.9, 1, 0]], [0.06], wood, 5)
    for (const side of [-1, 1]) wheel(m, [-0.5, 0.78, side * 0.98], 0.72, fine ? 12 : 8, 0.055, '#5a4330', '#6d5138', fine)
    m.box('woven', [-1.9, 1.02, -0.72], [0.9, 1.1, 0.72], '#7b6044', '')
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) m.limb('woven', [[-1.8 + i * 0.64, 1.05, side * 0.7], [-1.84 + i * 0.64, 1.75, side * 0.84]], [0.028], wood, 4)
    for (const side of [-1, 1]) for (const y of [1.4, 1.72]) m.limb('woven', [[-1.95, y, side * (0.78 + (y - 1.4) * 0.15)], [0.9, y, side * (0.78 + (y - 1.4) * 0.15)]], [0.03], wood, 4)
    const random = [0.2, 0.9, 0.4, 0.7, 0.1, 0.8, 0.5]
    m.net('soil', 5, 12, (i, j) => { // hay
      const [a, t] = [j / 12 * 6.283, i / 4]
      const r = Math.sqrt(1 - t ** 2.4) * (0.94 + random[(i * 3 + j) % 7] * 0.14) + 0.02
      return [-0.75 + Math.sin(a) * r * 1.1, 1.1 + t * 1.05, Math.cos(a) * r * 0.76]
    }, (i, j) => tone('#c2a45c', 0.8 + random[(i + j * 2) % 7] * 0.35), { loop: true })
    m.put([0.72, 0.64, 0], Math.PI / 2, 0.98, () => somebody(m, { skirt: '#3d5147', shirt: '#8d8f86', hair: 'hat', arms: [[[-0.26, 1.16, 0.1], [-0.12, 1.06, 0.34]], [[0.26, 1.16, 0.1], [0.12, 1.06, 0.34]]], fine: false }))
  })
  m.setDown(work.to)
}

/** Three bicycles by the west gate, and a woman who sweeps the path as she does every morning. */
function inside(work: Work) {
  const { at, whole, detail } = work
  const m = new Mason()
  m.group = 'early risers'
  for (const [i, [u, v, turn, colour]] of ([[-WALL_U + 9.6, 5.4, 0.12, '#31506a'], [-WALL_U + 9.4, 6.5, 0.2, '#7a2d27'], [-WALL_U + 9.7, 7.7, 0.06, '#35523c']] as const).slice(0, whole ? 3 : detail.shadows ? 2 : 0).entries()) m.put([u, at(u, v), v], turn, 1, () => {
    for (const x of [-0.52, 0.52]) wheel(m, [x, 0.34, 0], 0.32, whole ? 10 : 6, 0.018, '#26241f', '#8f8a80', whole)
    const pipe = (...line: Point[]) => m.limb('woven', line, [0.02], colour, 5)
    pipe([-0.52, 0.34, 0], [-0.16, 0.82, 0], [0.38, 0.8, 0], [-0.05, 0.32, 0], [-0.52, 0.34, 0])
    pipe([-0.05, 0.32, 0], [-0.18, 0.92, 0])
    pipe([0.52, 0.34, 0], [0.36, 0.86, 0], [0.33, 1.0, 0])
    m.limb('woven', [[0.3, 1.02, -0.26], [0.36, 1.04, 0], [0.3, 1.02, 0.26]], [0.014], '#7d7a74', 5)
    m.limb('woven', [[-0.3, 0.94, 0], [-0.05, 0.95, 0]], [[0.085, 0.03], [0.03, 0.02]], '#2b2622', 6)
    if (i < 2) m.box('woven', [0.46, 0.72, -0.15], [0.74, 0.95, 0.15], '#8b6f47', '')
  })
  const [u, v] = [-45, 3.1]
  m.put([u, at(u, v) + 0.06, v], -1.25, 1, () => {
    somebody(m, { skirt: '#7d3350', shirt: '#c9bca0', hair: 'bun', tall: 0.93, arms: [[[-0.25, 1.12, 0.14], [-0.06, 1.0, 0.33]], [[0.27, 1.14, 0.1], [0.12, 0.86, 0.34]]], fine: whole })
    m.limb('woven', [[-0.08, 1.12, 0.26], [0.14, 0.76, 0.36], [0.5, 0.2, 0.56]], [0.014], '#8a6b45', 4)
    m.limb('woven', [[0.48, 0.23, 0.55], [0.6, 0.06, 0.62], [0.74, 0.03, 0.72]], [[0.03, 0.03], [0.12, 0.05], [0.16, 0.02]], '#a98a52', 7)
  })
  // one who prays, before the door that faces them, and two who cross to the south porch
  const [pu, pv] = from(39, 176)
  m.put([pu, at(pu, pv), pv], 0.3, 1, () => somebody(m, { skirt: '#3f4f6c', shirt: '#d2c7b2', hair: 'bun', tall: 0.95, arms: HANGING, fine: whole }))
  m.put([pu + 1.2, at(pu + 1.2, pv + 0.5), pv + 0.5], -0.3, 1, () => somebody(m, { skirt: '#6a3b2a', shirt: '#9fa08a', hair: 'short', arms: HANGING, fine: whole }))
  m.setDown(work.to)
}

/** Two dim lamps at the west gate, lit since before dawn. */
function gateLamps({ at, lamps, to }: Work) {
  const m = new Mason()
  m.group = 'gate lamps'
  for (const v of [-6.6, 6.6]) {
    const u = -WALL_U - 5.4
    const y = at(u, v)
    m.lathe('woven', u, v, [[0.09, y - 0.2], [0.05, y + 0.3], [0.045, y + 2.5]], '#3a332c', 6)
    lamps.push({ u, v, y: y + 2.7, round: false })
  }
  m.setDown(to)
}

export function life(work: Work) {
  watchers(work)
  cart(work)
  inside(work)
  gateLamps(work)
}

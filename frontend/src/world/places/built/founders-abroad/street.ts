import { alongLine } from '../../kit/land/rows'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { Clay } from './Clay'
import { STREET } from './measures'
import { numbers, somebody, type Somebody } from './people'

/** A motorcycle taxi, its rider and somebody behind in helmets. It stands on nought and heads to where z grows. */
function taxi(fine: number): Clay {
  const clay = new Clay(fine)
  const [RED, BLACK] = ['#c8401f', '#17181a']
  for (const z of [-0.62, 0.66]) {
    clay.skin('paint', Math.round(18 * fine), 6, (p, q, out) => { const [a, b] = [p * 6.2832, q * 6.2832]; const r = 0.25 + Math.cos(b) * 0.055; return out.set(Math.sin(b) * 0.05, 0.3 + Math.sin(a) * r, z + Math.cos(a) * r) }, BLACK)
    clay.tube('paint', [[-0.045, 0.3, z, 0.17], [0.045, 0.3, z, 0.17]], '#8b8e92', 9, 1, [0, 1, 0])
  }
  clay.tube('paint', [[0, 0.3, 0.66, 0.035], [0, 0.72, 0.5, 0.035], [0, 0.98, 0.42, 0.04]], '#9a9da1', 6, 3)
  clay.tube('paint', [[0, 0.72, 0.46, 0.06], [0, 0.8, 0.28, 0.14, 0.12], [0, 0.79, 0.02, 0.13, 0.11], [0, 0.72, -0.12, 0.08]], RED, 9, 7, [0, 1, 0])
  clay.tube('paint', [[0, 0.74, 0.02, 0.1, 0.04], [0, 0.77, -0.3, 0.13, 0.055], [0, 0.79, -0.74, 0.11, 0.045], [0, 0.81, -0.9, 0.05, 0.03]], BLACK, 8, 6, [0, 1, 0])
  clay.tube('paint', [[0, 0.3, -0.62, 0.05], [0, 0.42, -0.1, 0.17, 0.15], [0, 0.44, 0.18, 0.16, 0.15], [0, 0.6, 0.36, 0.05]], '#54575c', 8, 6, [0, 1, 0])
  clay.bar('paint', [0.15, 0.32, 0.1], [0.17, 0.4, -0.85], 0.045, '#a5a8ac', 6)
  clay.bar('paint', [-0.34, 1.02, 0.33], [0.34, 1.02, 0.33], 0.018, BLACK, 5)
  clay.ball('paint', [0, 0.93, 0.53], [0.095, 0.09, 0.075], RED, 8)
  clay.ball('glowing', [0, 0.93, 0.575], [0.065, 0.065, 0.045], '#f4dfb6', 7)
  clay.box('glowing', [-0.05, 0.72, -0.95], [0.05, 0.78, -0.91], '#8a1510')
  clay.tube('paint', [[0, 0.34, -0.9, 0.06, 0.02], [0, 0.62, -0.72, 0.075, 0.025], [0, 0.64, -0.5, 0.06, 0.02]], RED, 6, 4, [0, 1, 0])
  somebody(clay, { at: [0, 0.37, -0.16], turn: 0, pose: 'ride', who: 21, top: '#c8401f', helmet: '#c8401f' })
  somebody(clay, { at: [0, 0.4, -0.58], turn: 0, pose: 'ride', who: 32, dress: true, helmet: '#d4502a' })
  return clay
}

/** A minibus of no make, white with a yellow line along it. Its nose is where z grows. */
function minibus(): Clay {
  const clay = new Clay()
  // across it from one side over the roof to the other, and along it from the tail to the nose
  const along: [z: number, low: number, top: number, wide: number, slant: number][] = [[-2.5, 0.5, 1.9, 0.8, 0], [-2.42, 0.36, 2.05, 0.88, 0], [-1.9, 0.3, 2.14, 0.92, 0], [1.1, 0.3, 2.13, 0.92, 0], [1.75, 0.3, 1.98, 0.91, 0.1], [2.3, 0.32, 1.28, 0.89, 0], [2.52, 0.38, 1.08, 0.84, 0], [2.58, 0.5, 0.86, 0.74, 0]]
  const rings = along.map(([z, low, top, w]) => [[w - 0.08, low], [w, low + 0.14], [w, 0.5 * (low + top)], [w * 0.95, top - 0.2], [w * 0.8, top - 0.03], [0, top + 0.02], [-w * 0.8, top - 0.03], [-w * 0.95, top - 0.2], [-w, 0.5 * (low + top)], [-w, low + 0.14], [-w + 0.08, low]].map(([x, y]) => [x, y, z] as const))
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j + 1 < rings[i].length; j++) clay.face('paint', [rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]], '#e3e2dc')
  clay.face('paint', [...rings[0]].reverse(), '#d6d5cf')
  clay.face('paint', rings[rings.length - 1], '#d6d5cf')
  for (const side of [-1, 1]) {
    const pane = (z0: number, z1: number, y0: number, y1: number, colour: string, out = 0.93) => clay.face('fittings', side > 0 ? [[out, y0, z1], [out, y0, z0], [out - 0.04, y1, z0], [out - 0.04, y1, z1]] : [[-out, y0, z0], [-out, y0, z1], [-out + 0.04, y1, z1], [-out + 0.04, y1, z0]], colour)
    for (const [a, b] of [[-2.2, -1.25], [-1.18, -0.2], [-0.13, 0.85], [0.95, 1.6]]) pane(a, b, 1.2, 1.78, '#10151b')
    clay.face('paint', side > 0 ? [[0.932, 0.86, 2], [0.932, 0.86, -2.3], [0.932, 1.02, -2.3], [0.932, 1.02, 2]] : [[-0.932, 0.86, -2.3], [-0.932, 0.86, 2], [-0.932, 1.02, 2], [-0.932, 1.02, -2.3]], '#d9a52c')
    clay.box('fittings', [side * 0.62 - 0.14, 0.68, 2.52], [side * 0.62 + 0.14, 0.84, 2.6], '#fffaf0')
    clay.box('fittings', [side * 0.72 - 0.08, 0.9, -2.53], [side * 0.72 + 0.08, 1.2, -2.48], '#a01010')
    for (const z of [-1.55, 1.6]) {
      clay.tube('fittings', [[side * 0.72, 0.33, z, 0.33], [side * 0.94, 0.33, z, 0.33]], '#0b0b0c', 14, 1, [0, 1, 0])
      clay.tube('fittings', [[side * 0.9, 0.33, z, 0.18], [side * 0.955, 0.33, z, 0.18]], '#74777b', 10, 1, [0, 1, 0])
    }
  }
  clay.face('fittings', [[-0.78, 1.34, 2.3], [0.78, 1.34, 2.3], [0.7, 1.96, 1.83], [-0.7, 1.96, 1.83]], '#10151b')
  clay.face('fittings', [[0.68, 1.25, -2.52], [-0.68, 1.25, -2.52], [-0.64, 1.82, -2.5], [0.64, 1.82, -2.5]], '#10151b')
  return clay
}

/** The street above the school, tidy and busy: painted kerbs, a cycle path, motorcycle taxis, a minibus, and people on their way. */
export function street(work: Work) {
  const { k, to, at, whole, detail, cars } = work
  k.group = 'own street'
  const long = whole ? 78 : 60
  const line = (v: number) => [-long, v, long, v]
  for (const [v, thick] of [[STREET.near, 0.3], [STREET.far, 0.3]] as const) alongLine(k, 'kerb', line(v), at, { high: 0.16, thick, colour: '#ffffff', step: 6, foot: 0.3 })
  // the pavements of pale slabs, and the red path for bicycles, laid on the land as it runs
  for (const [v0, v1, finish, colour, high] of [[STREET.walk, STREET.wall + 0.2, 'paving', '#b9aa98', 0.07], [STREET.cycle - 0.15, STREET.walk, 'painted', '#96584a', 0.045], [STREET.far - 3.4, STREET.far - 0.1, 'paving', '#b3a594', 0.07]] as const) alongLine(k, finish, line((v0 + v1) / 2), at, { high, thick: v1 - v0, colour, step: 6, foot: 0.3 })
  if (!detail.shadows) return
  const random = chance(88)
  const traffic: Stand[] = []
  const lanes = [[-28, 1], [-31.9, -1]] as const
  const near = (u: number, v: number, turn: number): Stand => ({ at: [u, at(u, v) + 0.02, v], turn, colour: undefined })
  for (const [u, lane] of whole ? [[-34, 0], [-17, 1], [6, 0], [9.5, 0], [33, 1], [51, 0], [-52, 1]] : [[6, 0], [-17, 1]]) traffic.push(near(u, lanes[lane][0] + random() * 0.8, lanes[lane][1] * Math.PI / 2))
  // three that wait at the kerb by the gate
  if (whole) traffic.push(near(5.5, -24.2, 1.9), near(7.2, -24.1, 1.8), near(8.9, -24.2, 1.95))
  for (const [finish, shape] of taxi(whole ? 0.6 : 0.45).shapes()) to.crowd(to.shape(`taxi ${finish}`, () => shape), traffic, { name: 'cars taxis', frame: 'building', finish, casts: true, receives: true, spare: 'detail' })
  if (!whole) return
  for (const [finish, shape] of minibus().shapes()) to.crowd(to.shape(`minibus ${finish}`, () => shape), [near(-26, -28.2, Math.PI / 2), near(-3, -32, -Math.PI / 2)], { name: 'cars minibus', frame: 'building', finish, casts: true, receives: true, spare: 'detail' })
  cars([{ at: [-46, -32.2], turn: -Math.PI / 2, colour: '#8d9096' }, { at: [43, -28.3], turn: Math.PI / 2, colour: '#2b3a52' }, { at: [63, -32], turn: -Math.PI / 2, colour: '#d6d4cd' }])
  const clay = new Clay(0.6)
  const next = numbers(5)
  const walkers: [number, number, number, Somebody['pose']][] = [[-21, -21.4, 1.57, 'walk'], [-20.2, -20.8, 1.57, 'walk'], [13, -21.2, -1.57, 'walk'], [27, -21.6, 1.57, 'walk'], [3.4, -21.3, 0.4, 'talk'], [4.3, -20.7, -1.9, 'stand'], [38, -20.9, -1.57, 'walk'], [-38, -21.1, -1.57, 'walk']]
  for (const [u, v, turn, pose] of walkers) somebody(clay, { at: [u, at(u, v), v], turn, pose, who: next(), dress: next() % 2 > 0 })
  clay.raise(to, 'people in the street', { spare: 'detail' })
}


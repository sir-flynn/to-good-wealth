import { Color, Vector3 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { Clay, mixed, stand, type Station, type Three, tone } from './Clay'
import { atPool } from './ground'
import { EGRETS, ELEPHANTS, from, GIRAFFES, heading, HERD, LOOSE } from './measures'

const [HIDE, DUST] = ['#8b8178', '#ab937c']
/** An elephant, 3 metres at the shoulder, looking to +z. Its trunk reaches down to the water, curls to its mouth, or swings as it walks. */
function elephant(clay: Clay, does: 'dips' | 'drinks' | 'walks', tusks = true) {
  const drinks = does !== 'walks'
  const skin = (_: number, round: number, { y }: Vector3) => mixed(DUST, HIDE, 0.35 + 0.5 * Math.min(round, 1 - round) * 2 - Math.max(0, y - 2.6) * 0.5)
  clay.tube('hide', [[0, 1.95, -1.62, 0.3, 0.34], [0, 2, -1.42, 0.62, 0.74], [0, 2.02, -0.85, 0.83, 0.94], [0, 1.94, -0.1, 0.9, 0.99], [0, 2.1, 0.62, 0.74, 0.92], [0, 2.32, 1.05, 0.5, 0.66], [0, 2.42, 1.25, 0.38, 0.46]], skin, 18, 20)
  clay.tube('hide', [[0, 2.5, 0.95, 0.34, 0.4], [0, 2.72, 1.28, 0.5, 0.58], [0, 2.55, 1.66, 0.43, 0.5], [0, 2.26, 1.9, 0.27, 0.3]], skin, 16, 12)
  const trunk: Station[] = does === 'dips'
    ? [[0, 2.4, 1.78, 0.29, 0.3], [0, 1.95, 2.16, 0.215], [0, 1.3, 2.42, 0.165], [0, 0.65, 2.62, 0.125], [0, 0.2, 2.8, 0.1], [0, 0.02, 2.95, 0.085]]
    : drinks ? [[0, 2.4, 1.78, 0.29, 0.3], [0, 2, 2.24, 0.215], [0, 1.45, 2.56, 0.165], [0, 1.02, 2.44, 0.13], [0, 1.08, 2.12, 0.105], [0, 1.55, 1.98, 0.085]]
    : [[0, 2.4, 1.78, 0.29, 0.3], [0, 1.9, 2.1, 0.21], [0, 1.25, 2.14, 0.155], [0.04, 0.65, 2.02, 0.115], [0.1, 0.32, 1.8, 0.09], [0.12, 0.34, 1.6, 0.07]]
  clay.tube('hide', trunk, skin, 12, 20)
  for (const [x, z, step] of [[-0.47, 0.62, 0.3], [0.47, 0.62, -0.28], [-0.46, -1.05, -0.24], [0.46, -1.05, 0.3]]) {
    const s = drinks ? step * 0.3 : step
    clay.tube('hide', [[x * 0.9, 1.9, z, 0.37, 0.46], [x, 1.15, z + s * 0.3, 0.29, 0.31], [x, 0.55, z + s * 0.75, 0.225, 0.24], [x, 0.12, z + s, 0.25, 0.27], [x, 0, z + s, 0.26, 0.28]], skin, 12, 12)
    for (const t of [-0.5, 0, 0.5]) clay.ball('plain', [x + Math.sin(t) * 0.24, 0.06, z + s + Math.cos(t) * 0.25], [0.06, 0.055, 0.035], '#b3a08c', 6)
  }
  // ears as large as doors, a little spread, thin and waved at their edge
  for (const side of [-1, 1]) {
    clay.skin('ear', 9, 7, (p, q, out) => {
      const x = q * (1.02 - 0.34 * Math.max(0, 0.5 - p) - 0.12 * Math.cos(p * 9))
      return out.set(side * (0.4 + x * 0.94), 3.02 + 0.16 * Math.sin(q * 3) - (side > 0 ? 1 - p : p) * (1.25 + 0.35 * Math.sin(q * 2.4)) - q * 0.06, 1.18 - x * 0.5 + 0.07 * Math.sin(p * 9 + q * 4))
    }, mixed(HIDE, DUST, 0.75).getStyle(), [1.2, 1.2])
    clay.skin('ear', 9, 7, (p, q, out) => {
      const x = q * (1.02 - 0.34 * Math.max(0, 0.5 - p) - 0.12 * Math.cos(p * 9))
      return out.set(side * (0.4 + x * 0.94), 3.02 + 0.16 * Math.sin(q * 3) - (side > 0 ? p : 1 - p) * (1.25 + 0.35 * Math.sin(q * 2.4)) - q * 0.06, 1.16 - x * 0.5 + 0.07 * Math.sin(p * 9 + q * 4))
    }, HIDE, [1.2, 1.2])
    if (tusks) clay.tube('plain', [[0.26 * side, 2.2, 1.85, 0.095], [0.38 * side, 1.78, 2.18, 0.085], [0.4 * side, 1.58, 2.58, 0.066], [0.32 * side, 1.7, 2.98, 0.016]], '#ebe7dc', 8, 9)
    clay.ball('plain', [0.42 * side, 2.68, 1.62], [0.035, 0.04, 0.05], '#1c1512', 6)
  }
  clay.tube('hide', [[0, 2.35, -1.6, 0.06], [0.05, 1.7, -1.78, 0.04], [0.02, 1.15, -1.74, 0.025]], HIDE, 6, 6)
  clay.ball('plain', [0.02, 1, -1.74], [0.05, 0.19, 0.05], '#2c2420', 6)
}

const [CREAM, FAWN] = ['#dcc297', '#c9a06c']
/** A giraffe, 5 metres to its horns, looking to +z. With `bows` it reaches forward into a tree. */
function giraffe(clay: Clay, bows: number) {
  const skin = (_: number, round: number) => mixed(CREAM, FAWN, Math.min(round, 1 - round) * 2)
  clay.tube('giraffe', [[0, 2.28, -0.98, 0.13, 0.16], [0, 2.42, -0.82, 0.31, 0.36], [0, 2.52, -0.2, 0.38, 0.46], [0, 2.66, 0.45, 0.35, 0.48], [0, 2.86, 0.78, 0.22, 0.34]], skin, 16, 16)
  const neck: Station[] = [[0, 2.72, 0.5, 0.24, 0.36], [0, 3.25, 0.86 + bows * 0.1, 0.17, 0.23], [0, 3.95, 1.18 + bows * 0.3, 0.125, 0.15], [0, 4.52, 1.44 + bows * 0.6, 0.11, 0.115]]
  clay.tube('giraffe', neck, skin, 12, 16)
  const [x, y, z] = neck[3]
  clay.within(stand([x, y, z], 0, 1, -0.05 + bows * 0.1), () => {
    clay.tube('plain', [[0, 0, -0.12, 0.1, 0.11], [0, 0.1, 0.04, 0.14, 0.14], [0, 0.02, 0.28, 0.095, 0.1], [0, -0.09, 0.5, 0.075, 0.07], [0, -0.12, 0.58, 0.05, 0.05]], (along) => mixed(FAWN, along > 0.8 ? '#6b5244' : CREAM, along), 10, 10)
    for (const side of [-1, 1]) {
      clay.tube('plain', [[0.06 * side, 0.18, 0, 0.03], [0.075 * side, 0.4, -0.05, 0.03], [0.075 * side, 0.43, -0.05, 0.035]], FAWN, 6, 4)
      clay.ball('plain', [0.076 * side, 0.43, -0.05], [0.042, 0.04, 0.042], '#2b1f1a', 6)
      clay.tube('plain', [[0.1 * side, 0.13, -0.05, 0.03, 0.02], [0.24 * side, 0.18, -0.1, 0.05, 0.02], [0.36 * side, 0.17, -0.12, 0.01]], CREAM, 6, 5)
      clay.ball('plain', [0.122 * side, 0.1, 0.1], [0.022, 0.03, 0.035], '#17100d', 6)
    }
  })
  clay.skin('plain', 1, 8, (p, q, out) => { // the mane, along the back of its neck
    const t = q * (neck.length - 1)
    const i = Math.min(neck.length - 2, Math.floor(t))
    const [a, b] = [neck[i], neck[i + 1]].map(([, h, far, , deep]) => [h + deep! * 0.55, far - deep! * 0.85] as const)
    return out.set(p * 0.02 - 0.01, a[0] + (b[0] - a[0]) * (t - i) + p * 0.05, a[1] + (b[1] - a[1]) * (t - i) - p * 0.12)
  }, '#7d4a30')
  for (const [lx, lz, step] of [[-0.2, 0.48, 0.16], [0.2, 0.48, -0.1], [-0.2, -0.66, -0.14], [0.2, -0.66, 0.14]]) {
    clay.tube('giraffe', [[lx, 2.45, lz, 0.17, 0.26], [lx, 1.75, lz + step * 0.1, 0.12, 0.15], [lx, 1.15, lz + step * 0.4, 0.085, 0.09]], skin, 9, 8)
    clay.tube('plain', [[lx, 1.2, lz + step * 0.38, 0.084, 0.09], [lx, 0.6, lz + step * 0.8, 0.055], [lx, 0.16, lz + step, 0.06], [lx, 0.02, lz + step, 0.085, 0.1]], (along) => mixed('#d8bd90', '#57443a', along * 1.6 - 0.9), 8, 9)
  }
  clay.tube('plain', [[0, 2.5, -0.98, 0.04], [0, 1.9, -1.16, 0.025], [0, 1.5, -1.16, 0.02]], FAWN, 5, 4)
  clay.ball('plain', [0, 1.22, -1.16], [0.05, 0.32, 0.05], '#1f1814', 6)
}

/** Any beast of the herds that is a few dots high: a body, a neck, a head and four legs, and its horns. */
function grazer(clay: Clay, body: string, belly: string, leg: string, high: number, horns: 'none' | 'lyre' | 'hooks', bows: boolean) {
  const skin = (_: number, round: number) => mixed(belly, body, (Math.min(round, 1 - round) * 2 - 0.25) * 4)
  const h = high
  clay.tube('plain', [[0, h * 0.74, -h * 0.58, h * 0.06], [0, h * 0.76, -h * 0.46, h * 0.18, h * 0.2], [0, h * 0.72, 0, h * 0.2, h * 0.22], [0, h * 0.78, h * 0.42, h * 0.17, h * 0.22], [0, h * 0.86, h * 0.56, h * 0.09, h * 0.13]], skin, 9, 8)
  const top: Three = bows ? [0, h * 0.28, h * 1.02] : [0, h * 1.18, h * 0.78]
  clay.tube('plain', [[0, h * 0.8, h * 0.42, h * 0.11, h * 0.15], [0, (h * 0.86 + top[1]) / 2, h * 0.72, h * 0.07, h * 0.09], [top[0], top[1], top[2], h * 0.06]], skin, 7, 5)
  clay.tube('plain', [[0, top[1] + h * 0.03, top[2] - h * 0.06, h * 0.05], [0, top[1], top[2] + h * 0.06, h * 0.066], [0, top[1] - h * 0.1, top[2] + h * 0.24, h * 0.035]], body, 6, 4)
  for (const [x, z, step] of [[-0.1, 0.38, 0.1], [0.1, 0.38, -0.07], [-0.1, -0.44, -0.08], [0.1, -0.44, 0.08]]) if (clay.fine < 0.4) clay.stick('plain', [x * h, h * 0.66, z * h], [x * h, 0, (z + step) * h], [h * 0.07, h * 0.03], leg)
  else clay.tube('plain', [[x * h, h * 0.66, z * h, h * 0.075], [x * h, h * 0.34, (z + step * 0.4) * h, h * 0.035], [x * h, 0, (z + step) * h, h * 0.026]], leg, 5, 4)
  if (horns !== 'none') for (const side of [-1, 1]) clay.tube('plain', horns === 'lyre'
    ? [[side * h * 0.03, top[1] + h * 0.06, top[2], h * 0.018], [side * h * 0.16, top[1] + h * 0.26, top[2] - h * 0.16, h * 0.014], [side * h * 0.1, top[1] + h * 0.52, top[2] - h * 0.12, h * 0.005]]
    : [[side * h * 0.03, top[1] + h * 0.06, top[2], h * 0.03], [side * h * 0.2, top[1] + h * 0.02, top[2], h * 0.022], [side * h * 0.22, top[1] + h * 0.16, top[2], h * 0.007]], '#2a221d', 5, 4)
  if (clay.fine > 0.4) clay.tube('plain', [[0, h * 0.84, -h * 0.6, h * 0.02], [0, h * 0.5, -h * 0.66, h * 0.02]], leg, 4, 2)
}

/** An egret: a white body on dark stilts, its neck a long S. */
function egret(clay: Clay) {
  clay.tube('plain', [[0, 0.5, -0.24, 0.02], [0, 0.56, -0.08, 0.07, 0.08], [0, 0.62, 0.08, 0.06, 0.07], [0, 0.78, 0.13, 0.025], [0, 0.9, 0.06, 0.02], [0, 0.98, 0.12, 0.028], [0, 0.97, 0.18, 0.012]], '#ebe7dc', 8, 18)
  clay.tube('plain', [[0, 0.97, 0.17, 0.011], [0, 0.95, 0.28, 0.003]], '#c99a3a', 5, 2)
  for (const side of [-0.025, 0.025]) clay.bar('plain', [side, 0.52, 0], [side, 0, 0.02], 0.007, '#24201c', 4)
}

/** The family on its way to the water, the giraffes at their tree, and the herds on the plain behind. */
export function animals({ to, at, whole, detail }: Work) {
  const fine = whole ? 1 : detail.shadows ? 0.55 : 0.42
  const random = chance(404)
  const wet = (u: number, v: number) => atPool(at, u, v)
  const crowd = (name: string, make: (clay: Clay) => void, stands: readonly { at: Spot; turn: number; size?: number; tint?: Color }[], finesse = fine) => {
    if (!stands.length) return
    const clay = new Clay(finesse)
    make(clay)
    for (const [finish, shape] of clay.shapes()) {
      to.crowd(to.shape(`${name} ${finish}`, () => shape), stands.map(({ at: [u, v], turn, size = 1, tint }): Stand => ({ at: [u, wet(u, v) - 0.02, v], turn, size, colour: tint ?? new Color(1, 1, 1) })), { name: `${name} ${finish}`, frame: 'building', finish, casts: true, receives: true })
    }
  }
  for (const { at: spot, towards, size, does, young } of ELEPHANTS) crowd(`elephant that ${does}${young ? ', young' : ''}`, (clay) => elephant(clay, does, !young), [{ at: spot, turn: heading(towards), size }], young ? fine * 0.7 : fine)
  crowd('giraffe', (clay) => giraffe(clay, 0.5), [{ at: GIRAFFES, turn: heading(300), size: 1.04 }])
  if (detail.shadows) crowd('giraffe that walks', (clay) => giraffe(clay, 0), [{ at: from(GIRAFFES, 9, 150), turn: heading(20), size: 0.9 }])
  crowd('egret', egret, EGRETS.map((spot, i) => ({ at: spot, turn: i * 1.7 })), whole ? 1 : 0.7)
  if (!detail.shadows) return
  // impala at the edge of the trees, and zebra and wildebeest in long files towards the hills
  const some = (many: number, middle: Spot, wide: number, deep: number, towards: number) => Array.from({ length: many }, () => {
    const [a, b] = [(random() + random() - 1) * wide, (random() + random() - 1) * deep]
    const [p, q] = from([0, 0], 1, towards)
    return { at: [middle[0] + p * a - q * b, middle[1] + q * a + p * b] as Spot, turn: heading(towards + (random() - 0.5) * 90 + (random() < 0.2 ? 180 : 0)), size: 0.88 + random() * 0.2 }
  })
  crowd('impala', (clay) => grazer(clay, '#a86a3a', '#e2cba4', '#b88a5a', 0.92, 'lyre', false), some(6, from([0, 0], 92, 315), 14, 6, 40), 0.7)
  crowd('impala that graze', (clay) => grazer(clay, '#a86a3a', '#e2cba4', '#b88a5a', 0.88, 'none', true), some(7, from([0, 0], 96, 318), 16, 7, 40), 0.7)
  if (!whole) return
  const files = (many: number, far: number) => [236, 262, 279].flatMap((towards, i) => some(Math.round(many / 3), from([0, 0], far + i * 130, towards), 130, 14, towards + 80))
  crowd('zebra', (clay) => grazer(clay, '#9d958a', '#e0d8ca', '#b9b0a3', 1.35, 'none', false), files(36, 330), 0.3)
  crowd('wildebeest', (clay) => grazer(clay, '#4d443f', '#5d534b', '#3a322e', 1.4, 'hooks', true), files(57, 420), 0.3)
}

/** The dust that the family has raised, with the sun in it. */
export function dust({ to, at, whole }: Work) {
  if (!whole) return
  const clay = new Clay()
  clay.put(LOOSE.dust, [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, y]) => ({ at: new Vector3(x, y, 0), light: new Vector3(0, 1, 0), colour: tone('#ffffff'), s: (x + 1) / 2, t: y })), [0, 1, 2, 0, 2, 3])
  const random = chance(9)
  const stands = Array.from({ length: 16 }, (_, i): Stand => {
    const [u, v] = from(HERD, 2 + i * 1.7, 262 + random() * 40)
    return { at: [u, at(u, v) - 0.4, v], size: [3 + i * 0.25, 1.6 + random() * 1.6 + i * 0.1, 1] }
  })
  to.crowd(to.shape('dust', () => clay.shapes().get(LOOSE.dust)!), stands, { name: 'dust', frame: 'building', finish: LOOSE.dust })
}

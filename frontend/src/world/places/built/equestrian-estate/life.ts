import { Matrix4, Quaternion, Euler, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { JUMPS, sandAt } from './arena'
import { type Clothes, figure, STANCES } from './figure'
import { COATS, type Coat, horse, lookingOut, POSES } from './horse'
import { Skin } from './loft'
import { BESIDE, BOXES, DEEP, MIDDLE, PADDOCK, WIDE } from './measures'
import { pole } from './shapes'

const stand = (u: number, y: number, v: number, turn: number, size = 1, pitch = 0) => new Matrix4().compose(new Vector3(u, y, v), new Quaternion().setFromEuler(new Euler(pitch, turn, 0, 'YXZ')), new Vector3(size, size, size))
const SKIN = ['#c99479', '#8a5a42', '#d9ab8e']

/** A saddle on its white cloth, and the leathers and irons under it. */
function saddle(s: Skin, fine: boolean) {
  const sides = fine ? 10 : 6
  s.tube([[0, 1.37, -0.3, 0.272, 0.235], [0, 1.37, -0.06, 0.288, 0.245], [0, 1.37, 0.28, 0.285, 0.245]], { sides, steps: 1, colour: '#dedad0' })
  s.tube([[0, 1.45, -0.27, 0.16, 0.235], [0, 1.44, -0.18, 0.235, 0.24], [0, 1.43, 0, 0.27, 0.215], [0, 1.44, 0.14, 0.255, 0.24], [0, 1.5, 0.21, 0.12, 0.17]], { sides, steps: fine ? 2 : 1, colour: '#3a2217' })
  if (fine) for (const x of [-0.3, 0.3]) s.tube([[x, 1.45, 0.06, 0.008, 0.018], [x * 1.08, 1.12, 0.02, 0.008, 0.016], [x * 1.1, 1, 0.02, 0.05, 0.02]], { sides: 4, steps: 1, colour: '#2b1b14' })
}
/** The reins, from the bit to somebody's hands. */
function reins(s: Skin, [my, mz]: readonly [number, number], hands: readonly (readonly [number, number, number])[]) {
  for (const [x, y, z] of hands) s.tube([[Math.sign(x) * 0.058, my + 0.1, mz - 0.06, 0.006, 0.012], [x * 0.7, (y + my) / 2 + 0.01, (z + mz) / 2, 0.006, 0.012], [x, y, z, 0.006, 0.012]], { sides: 4, steps: 2, colour: '#2b1a12' })
}

/** A spaniel, liver and white. */
function spaniel(s: Skin) {
  const [white, liver] = ['#d8d1c4', '#54301f']
  s.tube([[0, 0.33, -0.27, 0.05, 0.06, white], [0, 0.34, -0.18, 0.09, 0.1], [0, 0.34, 0, 0.095, 0.11, liver], [0, 0.35, 0.16, 0.1, 0.125], [0, 0.38, 0.25, 0.07, 0.09, white]], { sides: 9 })
  s.tube([[0, 0.38, 0.2, 0.07, 0.09, white], [0, 0.48, 0.28, 0.058, 0.065], [0, 0.54, 0.31, 0.05, 0.05, liver]], { sides: 8 })
  s.tube([[0, 0.56, 0.25, 0.04, 0.045, liver], [0, 0.57, 0.31, 0.066, 0.064], [0, 0.545, 0.38, 0.042, 0.042, white], [0, 0.525, 0.45, 0.034, 0.03], [0, 0.522, 0.475, 0.016, 0.014, '#1d1513']], { sides: 8 })
  for (const x of [-1, 1]) {
    s.tube([[x * 0.055, 0.6, 0.29, 0.015, 0.03, liver], [x * 0.085, 0.53, 0.29, 0.018, 0.05], [x * 0.08, 0.44, 0.3, 0.012, 0.045]], { sides: 6, side: [0, 0, 1] })
    for (const [z, lean] of [[0.2, 0.05], [-0.2, -0.06]]) s.tube([[x * 0.055, 0.33, z, 0.04, 0.06, white], [x * 0.06, 0.18, z - lean * 0.4, 0.026, 0.03], [x * 0.06, 0.04, z + lean * 0.4, 0.022, 0.024], [x * 0.06, 0.015, z + 0.04, 0.026, 0.014]], { sides: 6 })
  }
  s.tube([[0, 0.38, -0.26, 0.022, 0.025, liver], [0, 0.47, -0.36, 0.018, 0.035], [0, 0.53, -0.42, 0.006, 0.012, white]], { sides: 6 })
}

/** A wheelbarrow with straw in it, in the yard. Its handles are at nought, and it goes the way of `turn`. */
function barrow({ k, flowers }: Work, u: number, v: number, turn: number) {
  const [c, n] = [Math.cos(turn), Math.sin(turn)]
  const P = (x: number, y: number, z: number): Point => [u + x * c + z * n, 0.05 + y, v - x * n + z * c]
  k.group = 'own yard things'
  const [METAL, INSIDE] = ['#3e6a50', '#2c4a39']
  const [low, high] = [[[-0.19, 0.36, 0.78], [0.19, 0.36, 0.78], [0.19, 0.36, 1.18], [-0.19, 0.36, 1.18]], [[-0.3, 0.68, 0.6], [0.3, 0.68, 0.6], [0.3, 0.68, 1.46], [-0.3, 0.68, 1.46]]].map((ring) => ring.map(([x, y, z]) => P(x, y, z)))
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    k.quad('gloss', low[j], low[i], high[i], high[j], METAL)
    k.quad('gloss', low[i], low[j], high[j], high[i], INSIDE)
    pole(k, 'gloss', high[i], high[j], 0.014, METAL, 5)
  }
  for (const x of [-1, 1]) {
    pole(k, 'iron', P(x * 0.27, 0.74, 0.02), P(x * 0.24, 0.5, 0.62), 0.017, '#34363a', 6)
    pole(k, 'iron', P(x * 0.24, 0.5, 0.62), P(x * 0.06, 0.2, 1.5), 0.017, '#34363a', 6)
    pole(k, 'iron', P(x * 0.24, 0.4, 0.72), P(x * 0.25, 0, 0.66), 0.014, '#34363a', 5)
    pole(k, 'canvas', P(x * 0.272, 0.755, -0.03), P(x * 0.262, 0.7, 0.13), 0.023, '#1d1d1f', 6)
  }
  pole(k, 'canvas', P(-0.045, 0.2, 1.52), P(0.045, 0.2, 1.52), 0.2, '#1d1d1f', 14)
  pole(k, 'steel', P(-0.05, 0.2, 1.52), P(0.05, 0.2, 1.52), 0.1, '#8d9092', 10)
  const heap = [[0.29, 0.66], [0.24, 0.78], [0.12, 0.87], [0, 0.88]] as const
  for (let i = 0; i < 3; i++) for (let a = 0; a < 9; a++) {
    const at = (r: number, y: number, t: number) => P(Math.sin(t / 9 * 6.283) * r, y + 0.02 * Math.sin(t * 5), 1.02 + Math.cos(t / 9 * 6.283) * r * 1.4)
    const [[r0, y0], [r1, y1]] = [heap[i], heap[i + 1]]
    k.quad('thatch', at(r0, y0, a), at(r0, y0, a + 1), at(r1, y1, a + 1), at(r1, y1, a), '#a78c4c')
  }
  flowers(Array.from({ length: 46 }, (_, i) => {
    const [a, r] = [i * 2.4, 0.3 * Math.sqrt((i + 0.5) / 46)]
    const [pu, py, pv] = P(Math.sin(a) * r, 0.9 - r * r * 2.2, 1.02 + Math.cos(a) * r * 1.4)
    return { at: [pu, pv] as const, y: py - 0.03, size: 0.2, colour: i % 2 ? '#d6b568' : '#b3924a' }
  }), 'hedge')
}

/** Where somebody pushes a barrow over the cobbles, and which way. */
const GROOM = [-3, 0.05, 0.5, 2.2] as const

/** Everybody who is about this evening. The small screens keep those on which the picture hangs. */
export function life(work: Work) {
  const { at, to, detail } = work
  /** A phone has room for all of them but those far off. */
  const whole = detail.garden === 'whole' || detail.shadows !== false
  const fine = detail.mouldings
  const beasts = new Skin()
  const folk = new Skin()
  const sand = sandAt(work)
  const put = (s: Skin, ...where: Parameters<typeof stand>) => { s.place = stand(...where) }

  // heads over the half doors: a chestnut on the left, a bay beside the tower, and a grey on the right
  const OUT = 0.74
  const heads: [Coat, number, number, number][] = [[COATS.chestnut, -WIDE - OUT, BOXES[1], Math.PI / 2 - 0.25], [COATS.bay, BESIDE[1], -DEEP - OUT, -0.12], [COATS.grey, WIDE + OUT, BOXES[2], -Math.PI / 2 + 0.3], [COATS.dark, BESIDE[0], -DEEP - OUT, 0.2]]
  for (const [coat, u, v, turn] of heads.slice(0, whole ? 4 : 2)) {
    put(beasts, u, 0.05, v, turn)
    lookingOut(beasts, coat, fine)
  }
  // over the red fence
  const [{ at: [ju, jv], turn }] = JUMPS
  const rider: Clothes = { coat: '#3b2b52', legs: '#ded8ca', boots: '#1a1718', hat: '#16151a', skin: SKIN[0], high: true, helmet: true }
  for (const s of [beasts, folk]) put(s, ju, sand + 0.78, jv, turn, 1, -0.16)
  horse(beasts, POSES.jumping, COATS.grey, fine, { collar: '#2b1a12' })
  saddle(beasts, fine)
  figure(folk, STANCES.jumping, rider, fine)
  if (fine) reins(beasts, POSES.jumping.muzzle, STANCES.jumping.hands)
  // the mare, and her foal close by
  const grass = (s: Skin, u: number, v: number, way: number, size = 1) => put(s, u, at(u, v), v, way, size)
  const { left, front } = PADDOCK
  grass(beasts, left + 9.5, front - 6.5, -2)
  horse(beasts, POSES.grazing, COATS.chestnut, fine)
  grass(beasts, left + 13.4, front - 4.2, -1.1, 0.6)
  horse(beasts, POSES.standing, { ...COATS.chestnut, blaze: false }, fine)
  if (whole) {
    // the bay comes out under the arch, led by somebody, to ask about breakfast
    put(beasts, -0.35, 0.05, -4.6, 0.12)
    horse(beasts, POSES.walking, COATS.bay, fine, { collar: '#5a3320' })
    put(folk, 0.5, 0.05, -3.25, 0.12)
    figure(folk, STANCES.leading, { coat: '#3f5a46', legs: '#8a7d62', boots: '#2a2321', hat: '#6d6248', skin: SKIN[1], high: true }, fine)
    // the next to jump waits by the gate
    const [gu, gv] = [-3.6, MIDDLE[1] + 1.2]
    for (const s of [beasts, folk]) grass(s, gu, gv, 1.15)
    horse(beasts, POSES.standing, COATS.bay, fine, { collar: '#2b1a12' })
    saddle(beasts, fine)
    reins(beasts, POSES.standing.muzzle, STANCES.riding.hands)
    figure(folk, STANCES.riding, { ...rider, coat: '#7c2e33', skin: SKIN[2] }, fine)
    // one sweeps up, and one has come to watch with a mug of tea
    put(folk, ...GROOM)
    figure(folk, STANCES.pushing, { coat: '#2f4156', legs: '#4c4f58', boots: '#36513b', hat: '#4d463a', skin: SKIN[0], high: true }, fine)
    barrow(work, GROOM[0] + Math.sin(GROOM[3]) * 0.2, GROOM[2] + Math.cos(GROOM[3]) * 0.2, GROOM[3])
    put(folk, -1.5, 0.05, 1.9, 2.5)
    spaniel(folk)
    grass(folk, 17.4, 15.28, -0.05)
    figure(folk, STANCES.leaning, { coat: '#4b5a3e', legs: '#33415c', boots: '#3a2a20', skin: SKIN[2], hair: '#8d6a3c', hat: '#5b5444' }, fine)
    folk.tube([[0.13, 1.33, 0.44, 0.036, 0.036, '#e4dfd2'], [0.13, 1.42, 0.44, 0.036, 0.036]], { sides: 8, steps: 1 })
    // the far field
    if (fine) for (const [u, v, way, coat, rug] of [[72, -30, 2.2, COATS.dark], [79, -37, 0.6, COATS.bay, '#2f4a6b'], [-38, -44, 1.2, COATS.grey]] as [number, number, number, Coat, string?][]) {
      grass(beasts, u, v, way)
      horse(beasts, POSES.grazing, coat, false, { rug })
    }
  }
  to.add(beasts.shape(), { name: 'own horses', frame: 'building', finish: 'coat', casts: true, receives: true })
  to.add(folk.shape(), { name: 'own riders', frame: 'building', finish: 'coat', casts: true, receives: true })
}

import type { Faces, Point, Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { BAND } from './measures'
import { ball, board, limb, mixed, placed, type Put } from './parts'

// People and children of our own, each drawn joint by joint, so that they sit, play and lie in the grass. Nobody in particular.

/** Where each joint is, in metres for somebody 1.75 tall: x to their left, y up, z the way they face. */
interface Pose { hip: Point; chest: Point; head: Point; hands: [Point, Point]; elbows: [Point, Point]; knees: [Point, Point]; feet: [Point, Point] }
interface Looks { skin: string; hair: string; top: string; legs: string; shoes: string; /** A coat or a skirt, to so far over the ground. */ skirt?: number; long?: boolean; cap?: string }

const STAND: Pose = {
  hip: [0, 0.92, 0], chest: [0, 1.32, 0], head: [0, 1.64, 0.02], elbows: [[0.27, 1.12, -0.02], [-0.27, 1.12, -0.02]], hands: [[0.25, 0.87, 0.07], [-0.25, 0.87, 0.07]],
  knees: [[0.1, 0.48, 0.03], [-0.1, 0.48, 0.03]], feet: [[0.11, 0.05, 0], [-0.11, 0.05, 0]],
}
const POSES = {
  stand: STAND,
  wide: { ...STAND, elbows: [[0.46, 1.44, 0.03], [-0.46, 1.42, 0.03]], hands: [[0.72, 1.58, 0.1], [-0.72, 1.55, 0.1]], knees: [[0.14, 0.48, 0.03], [-0.14, 0.48, 0.03]], feet: [[0.18, 0.05, 0], [-0.18, 0.05, 0]] },
  wave: { ...STAND, hip: [0.02, 0.92, 0], head: [-0.01, 1.64, 0.02], elbows: [[0.4, 1.56, 0.04], [-0.3, 1.16, -0.08]], hands: [[0.42, 1.86, 0.08], [-0.16, 1.0, 0.1]], knees: [[0.1, 0.48, 0.03], [-0.13, 0.5, 0.08]], feet: [[0.1, 0.05, 0], [-0.17, 0.05, 0.08]] },
  walk: { ...STAND, elbows: [[0.27, 1.13, -0.12], [-0.27, 1.13, 0.1]], hands: [[0.24, 0.92, -0.14], [-0.23, 0.95, 0.27]], knees: [[0.09, 0.5, 0.2], [-0.09, 0.47, 0.02]], feet: [[0.09, 0.05, 0.3], [-0.09, 0.1, -0.34]] },
  push: { ...STAND, chest: [0, 1.31, 0.06], head: [0, 1.62, 0.1], elbows: [[0.27, 1.1, 0.04], [-0.27, 1.1, 0.04]], hands: [[0.2, 1.03, 0.34], [-0.2, 1.03, 0.34]], knees: [[0.09, 0.5, 0.2], [-0.09, 0.47, 0.02]], feet: [[0.09, 0.05, 0.3], [-0.09, 0.1, -0.34]] },
  sit: { hip: [0, 0.54, 0], chest: [0, 0.95, -0.06], head: [0, 1.28, -0.02], elbows: [[0.27, 0.78, 0], [-0.27, 0.78, 0]], hands: [[0.12, 0.62, 0.3], [-0.12, 0.62, 0.3]], knees: [[0.11, 0.52, 0.44], [-0.11, 0.52, 0.44]], feet: [[0.12, 0.06, 0.48], [-0.12, 0.06, 0.52]] },
  lawn: { hip: [0, 0.13, 0], chest: [0, 0.52, -0.16], head: [0, 0.84, -0.14], elbows: [[0.28, 0.3, -0.3], [-0.26, 0.42, 0.04]], hands: [[0.3, 0.05, -0.42], [-0.12, 0.4, 0.26]], knees: [[0.14, 0.44, 0.34], [-0.16, 0.38, 0.38]], feet: [[0.12, 0.06, 0.62], [-0.14, 0.06, 0.74]] },
  swing: { hip: [0, 0.16, 0], chest: [0, 0.54, -0.13], head: [0, 0.87, -0.1], elbows: [[0.36, 0.56, 0.03], [-0.36, 0.56, 0.03]], hands: [[0.4, 0.84, -0.02], [-0.4, 0.84, -0.02]], knees: [[0.1, 0.19, 0.42], [-0.1, 0.19, 0.42]], feet: [[0.1, 0.1, 0.84], [-0.1, 0.06, 0.82]] },
  dance: { ...STAND, hip: [0.03, 0.92, 0], chest: [0, 1.32, 0], head: [-0.03, 1.64, 0.02], elbows: [[0.3, 1.58, 0], [-0.44, 1.3, 0.06]], hands: [[0.16, 1.9, 0.02], [-0.7, 1.24, 0.12]], knees: [[0.1, 0.5, 0.02], [-0.24, 0.6, 0.22]], feet: [[0.09, 0.07, 0], [-0.16, 0.34, -0.08]] },
  climb: { ...STAND, elbows: [[0.26, 1.62, 0.16], [-0.26, 1.44, 0.18]], hands: [[0.14, 1.9, 0.26], [-0.14, 1.66, 0.28]], knees: [[0.2, 0.66, 0.2], [-0.16, 0.46, 0.14]], feet: [[0.14, 0.34, 0.16], [-0.12, 0.06, 0.14]] },
  kneel: { hip: [0, 0.42, 0], chest: [0, 0.78, 0.16], head: [0, 1.08, 0.28], elbows: [[0.27, 0.56, 0.24], [-0.27, 0.56, 0.24]], hands: [[0.14, 0.24, 0.46], [-0.14, 0.24, 0.46]], knees: [[0.11, 0.07, 0.16], [-0.11, 0.07, 0.16]], feet: [[0.11, 0.07, -0.3], [-0.11, 0.07, -0.3]] },
} satisfies Record<string, Pose>
export type Posture = keyof typeof POSES

const SKIN = 'skin'

/** Somebody, so much of 1.75 metres tall. A child has a larger head and shorter legs. */
export function person(k: Faces, place: Put, posture: Posture, tall: number, looks: Looks, fine: boolean) {
  const pose: Pose = POSES[posture]
  const size = tall / 1.75
  const child = tall < 1.45
  const put: Put = (x, y, z) => place(x * size, y * size, z * size)
  const p = ([x, y, z]: Point) => put(x, y, z)
  const n = fine ? 8 : 5
  const bone = (a: Point, b: Point, from: number, to: number, colour: string, ends = false) => limb(k, SKIN, p(a), p(b), from * size, to * size, colour, fine ? 7 : 4, ends)
  const { hip, chest, head } = pose
  const wide = child ? 0.9 : 1
  // the body: hips, waist, chest and shoulders, each an oval
  const oval = (at: Point, rx: number, rz: number) => Array.from({ length: n }, (_, i): Point => [at[0] + Math.sin(i / n * 6.2832) * rx * wide, at[1], at[2] + Math.cos(i / n * 6.2832) * rz * wide])
  const neck = mixed(chest, head, 0.48)
  const rings = [oval([hip[0], hip[1] - 0.07, hip[2]], 0.155, 0.12), oval(hip, 0.17, 0.125), oval(mixed(hip, chest, 0.45), 0.148, 0.105), oval(chest, 0.19, 0.122), oval(mixed(chest, neck, 0.62), 0.165, 0.095), oval(neck, 0.055, 0.055)]
  const out = (i: number): Point => {
    const [a, b] = [put(0, 0, 0), put(Math.sin(i / n * 6.2832), 0.15, Math.cos(i / n * 6.2832))]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    return [(b[0] - a[0]) / long, (b[1] - a[1]) / long, (b[2] - a[2]) / long]
  }
  rings.slice(1).forEach((ring, j) => ring.forEach((_, i) => {
    const m = (i + 1) % n
    k.quad(SKIN, p(rings[j][i]), p(rings[j][m]), p(ring[m]), p(ring[i]), j ? looks.top : looks.legs, undefined, [out(i), out(i + 1), out(i + 1), out(i)])
  }))
  if (looks.skirt !== undefined) {
    const [a, b] = [oval([hip[0], hip[1] + 0.06, hip[2]], 0.172, 0.13), oval([hip[0], looks.skirt, hip[2]], 0.27, 0.22)]
    a.forEach((_, i) => {
      const m = (i + 1) % n
      for (const [s, t] of [[i, m], [m, i]]) k.quad(SKIN, p(b[s]), p(b[t]), p(a[t]), p(a[s]), looks.top, undefined, [out(i), out(i + 1), out(i + 1), out(i)])
    })
  }
  for (const side of [0, 1]) {
    const x = side ? -1 : 1
    const shoulder: Point = [chest[0] + x * 0.185 * wide, chest[1] + 0.1, chest[2]]
    const [elbow, hand, knee, foot] = [pose.elbows[side], pose.hands[side], pose.knees[side], pose.feet[side]]
    bone(shoulder, elbow, 0.062, 0.05, looks.top, true)
    bone(elbow, mixed(elbow, hand, 0.84), 0.049, 0.038, looks.top)
    ball(k, SKIN, put, hand, [0.042, 0.05, 0.042], looks.skin, fine ? 6 : 4, 3)
    bone([hip[0] + x * 0.085, hip[1] - 0.02, hip[2]], knee, 0.086, 0.06, looks.legs, true)
    bone(knee, [foot[0], foot[1] + 0.03, foot[2]], 0.058, 0.042, child && looks.skirt !== undefined ? looks.skin : looks.legs)
    ball(k, SKIN, put, [foot[0], foot[1] - 0.005, foot[2] + 0.05], [0.05, 0.045, 0.125], looks.shoes, fine ? 7 : 4, 3)
  }
  bone(mixed(chest, head, 0.4), head, 0.05, 0.05, looks.skin)
  const big = child ? 1.28 : 1
  const at: Point = [head[0], head[1] + 0.02 * big, head[2]]
  ball(k, SKIN, put, at, [0.083 * big, 0.115 * big, 0.096 * big], looks.skin, fine ? 10 : 6, fine ? 7 : 4)
  // hair: a cap over the head, lower behind than before
  ball(k, SKIN, put, [at[0], at[1] + 0.022 * big, at[2] - 0.016 * big], [0.095 * big, 0.116 * big, 0.101 * big], looks.cap ?? looks.hair, fine ? 10 : 6, fine ? 5 : 3, [0.1, 1])
  ball(k, SKIN, put, [at[0], at[1] + (looks.long ? -0.05 : 0.01) * big, at[2] - 0.038 * big], [0.088 * big, (looks.long ? 0.17 : 0.1) * big, 0.078 * big], looks.hair, fine ? 8 : 5, 4)
  if (!fine) return
  ball(k, SKIN, put, [at[0], at[1] - 0.008 * big, at[2] + 0.094 * big], [0.013, 0.02, 0.016], looks.skin, 5, 3)
  for (const x of [-1, 1]) {
    ball(k, SKIN, put, [at[0] + x * 0.033 * big, at[1] + 0.02 * big, at[2] + 0.084 * big], [0.0095 * big, 0.012 * big, 0.008], '#2a211d', 5, 3)
    ball(k, SKIN, put, [at[0] + x * 0.084 * big, at[1], at[2]], [0.014, 0.026, 0.02], looks.skin, 5, 3)
  }
  if (looks.cap) board(k, SKIN, put, [at[0] - 0.07 * big, at[1] + 0.045 * big, at[2] + 0.06 * big], [at[0] + 0.07 * big, at[1] + 0.06 * big, at[2] + 0.17 * big], looks.cap)
}

/** The boy whose park it is. */
export const BOY: Looks = { skin: '#d9a283', hair: '#7a3d20', top: '#c8452f', legs: '#2f4162', shoes: '#e5dfd2' }
/** And the one on the swing. */
export const SWINGER: Looks = { skin: '#c68f6d', hair: '#2b1f1a', top: '#d9a13a', legs: '#3c4a63', shoes: '#b23b32' }

const [SKINS, HAIRS, TOPS, LEGS] = [['#d9a283', '#c08a68', '#8d5f43', '#e0b497', '#6f4934'], ['#2b1f1a', '#5b3a25', '#8d6b43', '#b9b3aa', '#33291f'], ['#2e4a66', '#8a3b38', '#c9bda4', '#4c6650', '#b98236', '#5d4f74', '#7c8b93', '#a8556a'], ['#2a2d35', '#4a4239', '#34425c', '#6a6252']]

/** A pram with its hood up. */
function pram(k: Faces, put: Put) {
  for (const x of [-0.24, 0.24]) for (const z of [-0.3, 0.34]) {
    const at = (a: number): Point => put(x, 0.17 + Math.sin(a) * 0.16, z + Math.cos(a) * 0.16)
    for (let i = 0; i < 10; i++) limb(k, 'iron', at(i / 10 * 6.2832), at((i + 1) / 10 * 6.2832), 0.018, 0.018, '#1f2124', 4)
  }
  for (const x of [-0.24, 0.24]) {
    limb(k, 'iron', put(x, 0.17, -0.3), put(x, 0.56, 0.2), 0.013, 0.013, '#9a9da0', 4)
    limb(k, 'iron', put(x, 0.17, 0.34), put(x, 0.58, -0.2), 0.013, 0.013, '#9a9da0', 4)
    limb(k, 'iron', put(x, 0.62, -0.3), put(x, 1.03, -0.56), 0.013, 0.013, '#9a9da0', 4)
  }
  limb(k, 'iron', put(-0.24, 1.03, -0.56), put(0.24, 1.03, -0.56), 0.019, 0.019, '#2a2c30', 5)
  ball(k, SKIN, put, [0, 0.72, 0.02], [0.24, 0.26, 0.44], '#2f4c56', 12, 5, [-1, 0.05])
  ball(k, SKIN, put, [0, 0.74, 0.12], [0.25, 0.34, 0.32], '#274049', 12, 5, [0, 1])
  ball(k, SKIN, put, [0, 0.76, -0.14], [0.21, 0.07, 0.24], '#e6dfcf', 10, 3, [0, 1])
}

/** A terrier, on its way to somebody. */
function dog(k: Faces, put: Put) {
  const COAT = '#d8cfbd'
  ball(k, SKIN, put, [0, 0.33, 0], [0.1, 0.11, 0.25], COAT, 9, 6)
  ball(k, SKIN, put, [0, 0.47, 0.27], [0.075, 0.08, 0.09], COAT, 8, 5)
  ball(k, SKIN, put, [0, 0.445, 0.36], [0.04, 0.04, 0.07], '#b9ad98', 7, 4)
  ball(k, SKIN, put, [0, 0.455, 0.425], [0.016, 0.014, 0.012], '#1c1a19', 5, 3)
  limb(k, SKIN, put(0, 0.37, 0.15), put(0, 0.46, 0.25), 0.07, 0.06, COAT, 7)
  for (const x of [-1, 1]) {
    limb(k, SKIN, put(x * 0.045, 0.52, 0.25), put(x * 0.06, 0.6, 0.25), 0.03, 0.004, '#8c6f52', 5)
    limb(k, SKIN, put(x * 0.055, 0.28, 0.17), put(x * 0.055, 0.02, 0.17 + x * 0.06), 0.035, 0.024, COAT, 5, true)
    limb(k, SKIN, put(x * 0.055, 0.28, -0.17), put(x * 0.055, 0.02, -0.19 - x * 0.06), 0.04, 0.024, COAT, 5, true)
  }
  limb(k, SKIN, put(0, 0.39, -0.22), put(0, 0.56, -0.3), 0.024, 0.01, COAT, 5, true)
}

/** A gardener's barrow with cut grass in it. */
function barrow(k: Faces, put: Put) {
  const G = '#3f6650'
  const tub = (y: number, w: number, z0: number, z1: number): Point[] => [put(-w, y, z1), put(w, y, z1), put(w, y, z0), put(-w, y, z0)]
  const [a, b] = [tub(0.3, 0.2, -0.24, 0.26), tub(0.62, 0.33, -0.4, 0.5)]
  for (let i = 0; i < 4; i++) {
    const m = (i + 1) % 4
    k.quad('gloss', a[i], a[m], b[m], b[i], G)
  }
  ball(k, 'hedge', put, [0, 0.58, 0.04], [0.3, 0.2, 0.42], '#587a32', 10, 4, [0, 1])
  for (const x of [-0.24, 0.24]) {
    limb(k, 'iron', put(x, 0.34, 0.3), put(x * 1.2, 0.6, -0.95), 0.018, 0.018, '#5b5f60', 5)
    limb(k, 'iron', put(x, 0.36, -0.16), put(x, 0.02, -0.28), 0.016, 0.016, '#5b5f60', 4)
    limb(k, 'iron', put(x * 0.3, 0.19, 0.58), put(x, 0.34, 0.26), 0.014, 0.014, '#5b5f60', 4)
  }
  for (let i = 0; i < 10; i++) {
    const at = (n: number): Point => put(0, 0.19 + Math.sin(n / 10 * 6.2832) * 0.16, 0.58 + Math.cos(n / 10 * 6.2832) * 0.16)
    limb(k, 'iron', at(i), at(i + 1), 0.035, 0.035, '#1e1f21', 5)
  }
}

/** Who is there, and what they are about. Those that matter most come first, for small screens have no room for the others. */
const ABOUT: readonly [at: Spot, turn: number, posture: Posture, tall: number, looks?: Partial<Looks>][] = [
  [[1.2, 53.5], -0.06, 'wide', 1.2, BOY],
  [[BAND.at[0] + 0.3, BAND.at[1] + 1.1], 0.3, 'dance', 1.22, { top: '#d9536a', legs: '#e9dccb', skirt: 0.5, long: true, hair: '#b98344', skin: '#e0b497', shoes: '#a8323e' }],
  [[-3.4, 27.5], 2.6, 'walk', 1.72, { top: '#2e4a66' }], [[-4.3, 27.9], 2.6, 'walk', 1.64, { top: '#b04a4f', skirt: 0.5, long: true }],
  [[1.1, 34], 0.06, 'push', 1.68, { top: '#4c6650', long: true }],
  [[-13.6, 27.6], -0.9, 'wave', 1.74, { top: '#7a5a8a', long: true }],
  [[17.2, 30.5], -1.9, 'lawn', 1.74, { top: '#c9bda4' }], [[18.6, 29.2], -1.2, 'lawn', 1.66, { top: '#8a3b38', long: true }],
  [[-10.2, -43.9], 2.9, 'climb', 1.3, { top: '#3f8a7c' }], [[-15.9, -43.8], 2.9, 'climb', 1.18, { top: '#c8a03a' }], [[-8.4, -45.6], 1.3, 'walk', 1.24, { top: '#c2543c' }],
  [[30, 13], 1.8, 'push', 1.76, { top: '#5d6b3c', legs: '#4a4239', cap: '#4b4a3c' }],
  [[-4.9, 58.6], 1.9, 'kneel', 1.66, { top: '#547a8c', long: true }],
  [[28.5, 2.6], 1.5, 'walk', 1.78], [[29.1, 1.8], 1.3, 'walk', 1.7, { skirt: 0.55, long: true }],
  [[-30.4, 4], 0.1, 'walk', 1.7], [[-24, 42.3], -1.9, 'walk', 1.75], [[-24.5, 41.2], -1.9, 'walk', 1.2, { top: '#d2783a' }],
  [[5.4, -12.5], 3, 'stand', 1.72], [[6.3, -12.9], 4.4, 'stand', 1.66, { long: true }], [[13.6, -33], 2.9, 'walk', 1.74],
  [[-8.6, 70.2], 1.57, 'walk', 1.76, { top: '#353a44' }], [[13.4, 64.9], -1.57, 'walk', 1.7, { top: '#a8556a', skirt: 0.45, long: true }], [[22, 78.6], -1.5, 'walk', 1.72],
]
const ONLY = 6

/** `seats` are the benches with somebody on them: where, and how they are turned. */
export function people(work: Work, seats: readonly { at: Spot; turn: number; n: number }[]) {
  const { k, at, whole } = work
  const random = chance(21)
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]
  const looks = (more: Partial<Looks> = {}): Looks => ({ skin: pick(SKINS), hair: pick(HAIRS), top: pick(TOPS), legs: pick(LEGS), shoes: pick(['#2b2623', '#5d4331', '#d9d4c8']), ...more })
  const ground = (u: number, v: number) => at(u, v) + (Math.hypot(u - BAND.at[0], v - BAND.at[1]) < BAND.side ? BAND.floor + 0.01 : 0)
  ABOUT.slice(0, whole ? undefined : ONLY).forEach(([spot, turn, posture, tall, more], i) => {
    k.group = i < 2 ? 'the two that matter' : 'people'
    const put = placed(spot, ground(...spot), turn)
    person(k, put, posture, tall, looks(more), whole || !i)
    if (posture !== 'push') return
    const before = placed(mixedSpot(spot, turn, more?.cap ? 1.35 : 0.9), ground(...spot), turn)
    if (more?.cap) barrow(k, before)
    else pram(k, before)
  })
  if (!whole) return
  k.group = 'people'
  for (const { at: spot, turn, n } of seats) for (let i = 0; i < n; i++) person(k, placed(mixedSpot(spot, turn + Math.PI / 2, (i - (n - 1) / 2) * 0.62 + 0.1), at(...spot) - 0.02, turn + (random() - 0.5) * 0.3), 'sit', 1.62 + random() * 0.16, looks(n > 1 ? { hair: '#b9b3aa', ...(i && { long: true }) } : {}), true)
  dog(k, placed([-2, 29.3], at(-2, 29.3), 2.9))
  // what the two in the grass have brought
  const lunch = placed([17.6, 30.2], at(17.6, 30.2), 0.4)
  board(k, 'canvas', lunch, [-0.8, 0.005, -0.6], [0.8, 0.03, 0.6], '#9a4a44')
  board(k, 'canvas', lunch, [-0.2, 0.03, -0.1], [0.1, 0.07, 0.12], '#e9e2d0')
}
const mixedSpot = ([u, v]: Spot, turn: number, by: number): Spot => [u + Math.sin(turn) * by, v + Math.cos(turn) * by]

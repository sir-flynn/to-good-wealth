import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Random } from '../../kit/random'
import { tube } from './draw'

// Those who are on the square, each drawn whole with clothes of their own. Nobody in particular.

export type Pose = 'stand' | 'walk' | 'talk' | 'loaf' | 'serve' | 'sit' | 'play'
export interface Person {
  at: Spot
  y: number
  /** The way somebody looks: 0 towards v, in radians. */
  turn: number
  pose?: Pose
  coat?: string
  legs?: string
  skirt?: string
  apron?: string
  hat?: string
  bag?: string
  /** Hair down to the shoulders. */
  long?: boolean
  tall?: number
}

const COATS = ['#2c3a55', '#6b2b35', '#a89c86', '#40584a', '#33343a', '#4f7390', '#7d6c50', '#855040', '#8d9aa0', '#54415f', '#94793f', '#c4bba8']
const LEGS = ['#22252c', '#3d3a38', '#2d3a55', '#6d6552', '#4a5566']
const SKIN = ['#c8967a', '#b48062', '#7d5138', '#d3a688', '#a06c4e']
const HAIR = ['#2b211b', '#4a3322', '#7b5a36', '#8a847b', '#1d1a19', '#7a452a', '#57402c', '#33261d']

const ARMS: Record<Pose, [elbow: Point, hand: Point][]> = {
  stand: [[[-0.25, 1.15, -0.03], [-0.23, 0.9, 0.06]], [[0.25, 1.15, -0.03], [0.22, 0.9, 0.06]]],
  walk: [[[-0.25, 1.16, -0.14], [-0.22, 0.95, -0.06]], [[0.25, 1.16, 0.06], [0.2, 0.98, 0.24]]],
  talk: [[[-0.27, 1.17, 0.03], [-0.2, 1.26, 0.27]], [[0.24, 1.14, 0], [0.06, 1.08, 0.2]]],
  loaf: [[[-0.28, 1.15, -0.02], [-0.16, 1.04, 0.19]], [[0.26, 1.18, 0.05], [0.27, 1.33, 0.27]]],
  serve: [[[-0.25, 1.16, 0.08], [-0.17, 1.05, 0.33]], [[0.25, 1.16, 0.08], [0.17, 1.05, 0.33]]],
  sit: [[[-0.25, 1.15, 0.05], [-0.14, 0.95, 0.27]], [[0.25, 1.15, 0.05], [0.14, 0.95, 0.27]]],
  play: [[[-0.3, 1.14, 0.06], [-0.3, 1.1, 0.26]], [[0.3, 1.14, 0.06], [0.34, 1.12, 0.27]]],
}

export function person(k: Kit, one: Person, random: Random, sides: number) {
  const of = (list: readonly string[]) => list[Math.floor(random() * list.length)]
  const { at: [u, v], y, turn, pose = 'stand', skirt, apron, hat, bag, long = random() < 0.4, tall = 0.93 + random() * 0.11 } = one
  const [coat, legs, skin, hair] = [one.coat ?? of(COATS), one.legs ?? of(LEGS), of(SKIN), of(HAIR)]
  const stout = 0.96 + random() * 0.16
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const sunk = pose === 'sit' || pose === 'play' ? 0.4 : 0
  const at = (x: number, h: number, z: number): Point => [u + (x * c + z * s) * tall, y + (h - sunk) * tall, v + (z * c - x * s) * tall]
  const across: Point = [c, 0, -s]
  const up = (rings: readonly (readonly [h: number, a: number, b: number, z?: number, x?: number])[], colour: string, n = sides) => tube(k, 'plain', rings.map(([h, a, b, z = 0, x = 0]) => ({ at: at(x, h, z), r: [a * tall, b * tall] as const })), colour, n, across)
  /** From joint to joint, in the person's own axes. */
  const limbs = (joints: readonly Point[], radii: readonly number[], colour: string, n = Math.max(4, sides - 2)) => tube(k, 'plain', joints.map((joint, i) => ({ at: at(...joint), r: [radii[i] * tall, radii[i] * tall] as const })), colour, n, across)

  const seated = sunk > 0
  const stride = pose === 'walk' ? 0.25 : 0.03
  for (const side of [-1, 1]) {
    const z = seated ? 0.42 : side * stride
    const bent = pose === 'walk' && side < 0
    const [knee, ankle]: [Point, Point] = seated ? [[side * 0.13, 0.86, 0.42], [side * 0.13, 0.47, 0.4]] : [[side * 0.095, bent ? 0.5 : 0.47, z * 0.45 + 0.035], [side * 0.1, bent ? 0.14 : 0.08, z]]
    limbs([[side * 0.085, 0.9, 0], knee, ankle], [0.092 * stout, 0.064, 0.046], skirt ? '#3b302c' : legs)
    const low = ankle[1] - 0.04
    tube(k, 'plain', [[-0.07, 0.02, 0.025], [-0.04, 0.045, 0.045], [0.06, 0.048, 0.04], [0.16, 0.035, 0.02]].map(([dz, a, b]) => ({ at: at(side * 0.1, low + b * 0.3, ankle[2] + dz), r: [a * tall, b * tall] as const })), '#26211e', 5, across)
  }
  if (skirt) up([[0.5, 0.235, 0.2], [0.8, 0.205, 0.165], [1, 0.16, 0.115]], skirt)
  const hem = skirt ? 0.94 : 0.8
  up([[hem, 0.185 * stout, 0.135 * stout], [1, 0.168 * stout, 0.122 * stout], [1.14, 0.18 * stout, 0.124 * stout], [1.3, 0.205, 0.124], [1.41, 0.19, 0.105], [1.465, 0.115, 0.08], [1.5, 0.065, 0.062]], coat)
  if (apron) up([[0.62, 0.19, 0.06, 0.1], [0.98, 0.172, 0.05, 0.09], [1.3, 0.12, 0.03, 0.105]], apron)
  ARMS[pose].forEach(([elbow, hand], i) => {
    const side = i ? 1 : -1
    limbs([[side * 0.16, 1.425, 0], [side * 0.205, 1.375, 0], [side * 0.222, 1.28, elbow[2] * 0.4], elbow, hand], [0.04, 0.058, 0.055, 0.047, 0.036], coat)
    const [hx, hy, hz] = hand
    up([[hy - 0.05, 0.02, 0.02, hz + 0.01, hx], [hy - 0.01, 0.036, 0.036, hz + 0.01, hx], [hy + 0.035, 0.022, 0.024, hz + 0.01, hx]], skin, 5)
  })
  up([[1.47, 0.056, 0.058], [1.57, 0.052, 0.056, 0.005]], skin)
  up([[1.545, 0.032, 0.036, 0.03], [1.575, 0.06, 0.07, 0.02], [1.63, 0.076, 0.094, 0.012], [1.69, 0.08, 0.1, 0.006], [1.74, 0.07, 0.088, 0.002], [1.775, 0.03, 0.04]], skin)
  if (sides > 6) up([[1.622, 0.01, 0.012, 0.1], [1.64, 0.014, 0.022, 0.102], [1.672, 0.008, 0.01, 0.1]], skin, 4)
  if (sides > 8) for (const side of [-1, 1]) up([[1.666, 0.009, 0.006, 0.096, side * 0.03], [1.676, 0.012, 0.008, 0.096, side * 0.03], [1.684, 0.008, 0.005, 0.096, side * 0.03]], '#2a211d', 4)
  if (hat) {
    up([[1.7, 0.094, 0.114, 0], [1.74, 0.092, 0.11, -0.004], [1.79, 0.07, 0.085, -0.008], [1.81, 0.02, 0.03, -0.008]], hat)
    up([[1.7, 0.07, 0.07, 0.075], [1.715, 0.06, 0.06, 0.07]], hat)
  }
  const back = long ? 1.44 : 1.6
  up([[back, 0.058, 0.03, -0.075], [1.64, 0.083, 0.068, -0.042], [1.7, 0.087, 0.096, -0.012], ...(hat ? [] : [[1.75, 0.08, 0.1, -0.006], [1.79, 0.052, 0.064, -0.006], [1.805, 0.012, 0.016, -0.006]] as const)], hair)
  if (bag) {
    up([[0.72, 0.03, 0.13, 0, 0.27], [0.76, 0.05, 0.16, 0, 0.27], [0.98, 0.04, 0.14, 0, 0.27]], bag, 6)
    limbs([[0.27, 0.98, 0], [0.12, 1.46, 0.02]], [0.012, 0.012], bag, 4)
  }
  if (pose === 'loaf') { // a long loaf under one arm, its end out in front
    tube(k, 'plain', [[-0.2, 0.01], [-0.16, 0.05], [0.05, 0.062], [0.28, 0.058], [0.36, 0.01]].map(([z, r]) => ({ at: at(-0.235 - z * 0.05, 1.12 + z * 0.12, z), r: [r, r] as const })), '#b5803f', 7, across)
  }
  if (pose === 'play') { // a red accordion: two boxes and the folds between them
    for (const [x0, x1] of [[-0.31, -0.2], [0.2, 0.31]]) up([[0.94, (x1 - x0) / 2, 0.1, 0.25, (x0 + x1) / 2], [0.96, (x1 - x0) / 2, 0.12, 0.25, (x0 + x1) / 2], [1.3, (x1 - x0) / 2, 0.12, 0.25, (x0 + x1) / 2], [1.32, (x1 - x0) / 2, 0.1, 0.25, (x0 + x1) / 2]], '#8e1f25', 4)
    for (let i = 0; i < 9; i++) up([[0.97, 0.016, 0.1, 0.25, -0.18 + i * 0.045], [1.29, 0.016, 0.1, 0.25, -0.18 + i * 0.045]], i % 2 ? '#d8d0bd' : '#26211f', 4)
  }
}

/** A dog on its four legs, its head up. */
export function dog(k: Kit, [u, v]: Spot, y: number, turn: number, colour: string, size = 1, sides = 8) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (x: number, h: number, z: number): Point => [u + (x * c + z * s) * size, y + h * size, v + (z * c - x * s) * size]
  const across: Point = [c, 0, -s]
  const run = (rings: readonly (readonly [x: number, h: number, z: number, a: number, b?: number])[], tone = colour, n = sides) => tube(k, 'plain', rings.map(([x, h, z, a, b = a]) => ({ at: at(x, h, z), r: [a * size, b * size] as const })), tone, n, across)
  run([[0, 0.43, -0.34, 0.03], [0, 0.44, -0.29, 0.085, 0.095], [0, 0.43, -0.08, 0.085, 0.1], [0, 0.44, 0.14, 0.1, 0.13], [0, 0.49, 0.25, 0.07, 0.1], [0, 0.6, 0.33, 0.055, 0.065], [0, 0.66, 0.37, 0.04]])
  run([[0, 0.66, 0.27, 0.02], [0, 0.67, 0.31, 0.062, 0.06], [0, 0.66, 0.4, 0.058, 0.056], [0, 0.63, 0.46, 0.032, 0.034], [0, 0.62, 0.55, 0.022, 0.022]])
  for (const side of [-1, 1]) {
    run([[side * 0.045, 0.72, 0.32, 0.03, 0.014], [side * 0.075, 0.66, 0.34, 0.03, 0.012], [side * 0.082, 0.59, 0.35, 0.012, 0.008]], '#2c2119', 5)
    run([[side * 0.06, 0.42, 0.17, 0.045], [side * 0.06, 0.2, 0.18, 0.024], [side * 0.06, 0.03, 0.17, 0.022], [side * 0.06, 0.01, 0.21, 0.02]], colour, 5)
    run([[side * 0.06, 0.45, -0.25, 0.07], [side * 0.065, 0.27, -0.24, 0.035], [side * 0.065, 0.16, -0.31, 0.022], [side * 0.065, 0.02, -0.28, 0.022]], colour, 5)
  }
  run([[0, 0.49, -0.33, 0.025], [0, 0.6, -0.43, 0.02], [0, 0.72, -0.46, 0.008]], colour, 5)
}

/** A herring gull, standing with folded wings or on the wing. */
export function gull(k: Kit, [u, y, v]: Point, turn: number, flying: number | null, sides = 7) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (x: number, h: number, z: number): Point => [u + x * c + z * s, y + h, v + z * c - x * s]
  const across: Point = [c, 0, -s]
  const run = (rings: readonly (readonly [x: number, h: number, z: number, a: number, b?: number])[], tone: string, n = sides) => tube(k, 'plain', rings.map(([x, h, z, a, b = a]) => ({ at: at(x, h, z), r: [a, b] as const })), tone, n, across)
  const [WHITE, GREY, BLACK] = ['#dfe0dd', '#8f989f', '#222426']
  const lift = flying === null ? 0.2 : 0
  const nose = flying === null ? 0.09 : 0.02
  run([[0, lift, -0.27, 0.045, 0.012], [0, lift + 0.015, -0.18, 0.055, 0.04], [0, lift + 0.03, -0.02, 0.085, 0.08], [0, lift + 0.05, 0.1, 0.065, 0.065], [0, lift + 0.06 + nose, 0.17, 0.042, 0.045], [0, lift + 0.065 + nose, 0.22, 0.038, 0.04], [0, lift + 0.06 + nose, 0.25, 0.014]], WHITE)
  run([[0, lift + 0.055 + nose, 0.24, 0.014], [0, lift + 0.045 + nose, 0.305, 0.005]], '#d6a72d', 4)
  if (flying === null) {
    for (const side of [-1, 1]) {
      run([[side * 0.055, lift + 0.07, 0.08, 0.012, 0.03], [side * 0.075, lift + 0.055, -0.04, 0.022, 0.062], [side * 0.05, lift + 0.04, -0.2, 0.014, 0.035]], GREY, 5)
      run([[side * 0.05, lift + 0.04, -0.2, 0.014, 0.034], [side * 0.02, lift + 0.03, -0.34, 0.006, 0.008]], BLACK, 5)
      run([[side * 0.03, lift - 0.03, -0.01, 0.008], [side * 0.03, 0, 0, 0.008]], '#c98f82', 3)
    }
    return
  }
  for (const side of [-1, 1]) { // each wing in two pieces, its tip black
    const spar: [number, number, number, number][] = [[0.05, 0.05, 0.09, 0.2], [0.34, 0.05 + 0.16 * flying, 0.13, 0.19], [0.56, 0.05 + 0.2 * flying, 0.06, 0.13], [0.72, 0.03 + 0.17 * flying, -0.05, 0.03]]
    spar.slice(1).forEach(([x1, h1, z1, w1], i) => {
      const [x0, h0, z0, w0] = spar[i]
      const four = [at(side * x0, h0, z0 - w0), at(side * x0, h0, z0), at(side * x1, h1, z1), at(side * x1, h1, z1 - w1)] as const
      k.quad('cloths', ...(side > 0 ? four : [four[3], four[2], four[1], four[0]]) as [Point, Point, Point, Point], i === 2 ? BLACK : i ? '#a4abb0' : GREY)
    })
  }
}

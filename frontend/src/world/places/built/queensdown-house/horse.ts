import type { Point } from '../../kit/building/Faces'
import type { Shape } from '../../kit/shape'
import { Clay, type Ring } from './clay'

// A thoroughbred and who rides it, standing square and facing v. The shader in string.ts bends their joints as they go. Limbs: 1 and 2 are the
// hind legs, 3 and 4 the fore legs, 5 the neck and head, 6 the tail, 7 the rider, and 0 all that is one with the back.

/** What is dyed by itself: the coat, its dark points, the silks, the cap, and all the rest in colours of its own. */
export type Cloth = 'coat' | 'points' | 'silks' | 'cap' | 'rest'
const WHITE = '#ffffff'
const ring = (y: number, z: number, wide: number, high: number, joint = 0, x = 0, colour?: string): Ring => ({ at: [x, y, z], wide, high, joint, colour })

function legs(to: Record<Cloth, Clay>, sides: number) {
  for (const [i, x] of [-0.13, 0.13].entries()) {
    for (const each of Object.values(to)) each.limb = 1 + i
    to.coat.skin([ring(1.42, -0.66, 0.1, 0.14, -0.8, x * 0.9), ring(1.2, -0.6, 0.135, 0.25, -0.4, x), ring(0.99, -0.52, 0.115, 0.185, 0.4, x), ring(0.8, -0.62, 0.07, 0.1, 1, x), ring(0.66, -0.75, 0.05, 0.065, 1.2, x), ring(0.57, -0.8, 0.05, 0.065, 1.5, x)], WHITE, sides)
    to.points.skin([ring(0.6, -0.81, 0.048, 0.066, 1.45, x), ring(0.5, -0.8, 0.042, 0.055, 1.8, x), ring(0.34, -0.775, 0.033, 0.042, 2, x), ring(0.2, -0.765, 0.044, 0.05, 2.5, x), ring(0.1, -0.72, 0.035, 0.038, 3, x), ring(0.06, -0.69, 0.052, 0.055, 3, x), ring(0.005, -0.66, 0.06, 0.072, 3, x)], WHITE, sides)
    for (const each of Object.values(to)) each.limb = 3 + i
    to.coat.skin([ring(1.4, 0.38, 0.1, 0.17, -0.8, x * 0.9), ring(1.16, 0.44, 0.12, 0.2, -0.3, x), ring(0.96, 0.46, 0.085, 0.115, 0.5, x), ring(0.74, 0.47, 0.056, 0.066, 1, x), ring(0.6, 0.47, 0.046, 0.052, 1.2, x), ring(0.53, 0.475, 0.05, 0.056, 1.5, x)], WHITE, sides)
    to.points.skin([ring(0.56, 0.475, 0.05, 0.057, 1.45, x), ring(0.46, 0.47, 0.038, 0.044, 1.9, x), ring(0.32, 0.465, 0.032, 0.039, 2, x), ring(0.19, 0.46, 0.042, 0.048, 2.5, x), ring(0.1, 0.5, 0.034, 0.037, 3, x), ring(0.06, 0.53, 0.051, 0.054, 3, x), ring(0.005, 0.56, 0.059, 0.071, 3, x)], WHITE, sides)
  }
}

/** The body, its neck stretched low, and its head. */
function body(to: Record<Cloth, Clay>, sides: number) {
  for (const each of Object.values(to)) each.limb = 0
  to.coat.skin([ring(1.34, -0.99, 0.07, 0.1), ring(1.36, -0.92, 0.17, 0.2), ring(1.36, -0.76, 0.25, 0.27), ring(1.34, -0.52, 0.275, 0.3), ring(1.33, -0.24, 0.255, 0.265), ring(1.29, 0.02, 0.27, 0.285), ring(1.27, 0.26, 0.265, 0.32), ring(1.29, 0.46, 0.235, 0.325), ring(1.31, 0.62, 0.185, 0.25), ring(1.32, 0.73, 0.1, 0.14)], WHITE, sides)
  for (const each of Object.values(to)) each.limb = 5
  to.coat.skin([ring(1.4, 0.38, 0.13, 0.3, 0.1), ring(1.43, 0.56, 0.145, 0.27, 0.5), ring(1.52, 0.78, 0.115, 0.205, 1), ring(1.62, 1, 0.085, 0.16, 1), ring(1.71, 1.2, 0.07, 0.125, 1), ring(1.76, 1.33, 0.06, 0.09, 1)], WHITE, sides)
  to.coat.skin([ring(1.79, 1.3, 0.05, 0.06, 1), ring(1.755, 1.36, 0.083, 0.115, 1), ring(1.68, 1.46, 0.088, 0.135, 1), ring(1.6, 1.56, 0.068, 0.1, 1), ring(1.51, 1.68, 0.052, 0.073, 1), ring(1.45, 1.76, 0.055, 0.068, 1), ring(1.41, 1.81, 0.042, 0.045, 1, 0, '#7a7274')], WHITE, sides)
  for (const x of [-0.055, 0.055]) {
    to.coat.skin([ring(1.82, 1.31, 0.028, 0.02, 1, x), ring(1.88, 1.28, 0.03, 0.015, 1, x * 1.15), ring(1.95, 1.25, 0.006, 0.005, 1, x * 1.1)], WHITE, 4)
    to.rest.ball([x * 1.42, 1.715, 1.45], [0.018, 0.026, 0.03], '#151013', 4)
  }
}

/** Mane and tail, blown back. */
function hair({ points }: Record<Cloth, Clay>, fine: boolean) {
  points.limb = 5
  points.skin([ring(1.62, 0.44, 0.02, 0.05, 0.3), ring(1.69, 0.66, 0.035, 0.085, 0.8), ring(1.76, 0.92, 0.04, 0.085, 1), ring(1.83, 1.14, 0.035, 0.07, 1), ring(1.87, 1.3, 0.03, 0.035, 1)], WHITE, fine ? 6 : 4)
  points.limb = 6
  points.skin([ring(1.5, -0.95, 0.045, 0.045, 0), ring(1.52, -1.1, 0.065, 0.06, 0.4), ring(1.44, -1.32, 0.085, 0.08, 0.8), ring(1.3, -1.52, 0.075, 0.075, 1), ring(1.13, -1.68, 0.045, 0.05, 1), ring(1.02, -1.76, 0.012, 0.012, 1)], WHITE, fine ? 7 : 4)
}

/** Somebody small, folded forward over the neck, out of the saddle, with knees high. */
function rider({ silks, cap, rest }: Record<Cloth, Clay>, fine: boolean, sides: number) {
  for (const each of [silks, cap, rest]) each.limb = 0
  // the cloth under the saddle, the saddle and its girth
  silks.skin([ring(1.44, -0.34, 0.265, 0.2), ring(1.42, -0.1, 0.287, 0.245), ring(1.42, 0.2, 0.285, 0.25), ring(1.44, 0.36, 0.25, 0.22)], '#b9b6b0', fine ? 10 : 6)
  rest.skin([ring(1.66, -0.24, 0.11, 0.045), ring(1.66, -0.02, 0.13, 0.05), ring(1.67, 0.2, 0.1, 0.06)], '#3b2618', 6)
  for (const each of [silks, cap, rest]) each.limb = 7
  silks.skin([ring(2.02, -0.2, 0.13, 0.1), ring(2.06, -0.06, 0.165, 0.135), ring(2.13, 0.14, 0.17, 0.135), ring(2.21, 0.32, 0.195, 0.125), ring(2.26, 0.43, 0.13, 0.085), ring(2.29, 0.49, 0.06, 0.055)], WHITE, sides)
  rest.ball([0, 2.35, 0.6], [0.075, 0.1, 0.088], '#c99b7e', sides)
  cap.skin([ring(2.37, 0.5, 0.06, 0.075), ring(2.395, 0.56, 0.105, 0.115), ring(2.43, 0.64, 0.1, 0.085), ring(2.44, 0.7, 0.05, 0.03)], WHITE, sides)
  cap.skin([ring(2.395, 0.69, 0.085, 0.014), ring(2.365, 0.78, 0.06, 0.01)], WHITE, sides)
  for (const x of [-1, 1]) {
    const [hip, knee, foot]: Point[] = [[x * 0.1, 2, -0.12], [x * 0.29, 1.68, 0.27], [x * 0.3, 1.33, -0.02]]
    rest.limbOf(hip, knee, 0.105, 0.072, '#ece7dc', sides).limbOf(knee, foot, 0.064, 0.045, '#1f1712', sides)
    rest.skin([{ at: [foot[0], foot[1] - 0.03, foot[2] - 0.06], wide: 0.035, high: 0.04 }, { at: [foot[0], foot[1] - 0.05, foot[2] + 0.08], wide: 0.04, high: 0.035 }, { at: [foot[0], foot[1] - 0.055, foot[2] + 0.16], wide: 0.025, high: 0.022 }], '#1f1712', 5)
    const [shoulder, elbow, hand]: Point[] = [[x * 0.18, 2.2, 0.32], [x * 0.27, 1.95, 0.42], [x * 0.1, 1.79, 0.74]]
    silks.limbOf(shoulder, elbow, 0.062, 0.05, WHITE, Math.min(6, sides)).limbOf(elbow, hand, 0.048, 0.034, WHITE, Math.min(6, sides))
    rest.ball([hand[0], hand[1], hand[2] + 0.03], [0.034, 0.036, 0.045], '#2a221f', 5)
    if (fine) rest.limbOf([hand[0], hand[1], hand[2] + 0.04], [x * 0.065, 1.5, 1.66], 0.009, 0.009, '#2b1c14', 3) // the rein
    if (fine) rest.limbOf([x * 0.27, 1.6, 0.1], [foot[0], foot[1] + 0.02, foot[2] + 0.04], 0.014, 0.014, '#3b2618', 3)
  }
}

/** All of it, each cloth a shape of its own; or what throws a shade on the ground as one. */
export function horse(fine: boolean): Record<Cloth, Shape> {
  const parts: Record<Cloth, Clay> = { coat: new Clay(), points: new Clay(), silks: new Clay(), cap: new Clay(), rest: new Clay() }
  draw(parts, fine)
  return { coat: parts.coat.build(true), points: parts.points.build(true), silks: parts.silks.build(true), cap: parts.cap.build(true), rest: parts.rest.build(true) }
}
export function shadeOf(): Shape {
  const all = new Clay()
  draw({ coat: all, points: all, silks: all, cap: new Clay(), rest: new Clay() }, false, [4, 3, 3])
  return all.build(true)
}
function draw(parts: Record<Cloth, Clay>, fine: boolean, [round, limbs, others] = fine ? [14, 8, 8] : [8, 5, 5]) {
  body(parts, round)
  legs(parts, limbs)
  hair(parts, fine)
  rider(parts, fine, others)
}

import type { Point } from '../../kit/building/Faces'
import type { Shape } from '../../kit/shape'
import { Clay } from './clay'

// Those who are up at seven: nobody in particular. Each faces v, and stands or sits on nought.

interface Dressed { coat: string; legs: string; hair: string; skin?: string; boots?: string }

/** The head on its neck, with hair or a flat cap. */
function head(c: Clay, [u, y, v]: Point, { hair, skin = '#d6a587' }: Dressed, cap?: string) {
  c.limbOf([u, y - 0.2, v - 0.03], [u, y - 0.06, v], 0.052, 0.05, skin, 8)
  c.skin([[-0.115, 0.045, 0.05, 0.035], [-0.08, 0.06, 0.072, 0.026], [-0.02, 0.078, 0.092, 0.014], [0.05, 0.08, 0.097, 0.004], [0.1, 0.062, 0.078, 0]].map(([h, wide, high, out]) => ({ at: [u, y + h, v + out] as const, wide, high })), skin, 10)
  c.ball([u, y - 0.012, v + 0.108], [0.013, 0.024, 0.02], skin, 5)
  c.skin([[-0.06, 0.07, 0.045, -0.055], [0, 0.088, 0.075, -0.035], [0.07, 0.09, 0.1, -0.012], [0.125, 0.055, 0.065, -0.008]].map(([h, wide, high, out]) => ({ at: [u, y + h, v + out] as const, wide, high })), hair, 9)
  if (cap) c.skin([[0.07, 0.1, 0.115, 0.008], [0.11, 0.108, 0.128, 0.012], [0.145, 0.06, 0.075, 0]].map(([h, wide, high, out]) => ({ at: [u, y + h, v + out] as const, wide, high })), cap, 10).ball([u, y + 0.075, v + 0.135], [0.07, 0.01, 0.05], cap, 7)
}
/** Shoulder, elbow and hand. */
function arm(c: Clay, a: Point, b: Point, h: Point, coat: string, skin = '#d6a587') {
  c.limbOf(a, b, 0.062, 0.05, coat, 7).limbOf(b, h, 0.05, 0.036, coat, 7).ball([h[0], h[1], h[2]], [0.036, 0.04, 0.045], skin, 6)
}

/** Somebody on their feet: with a mug of tea in both hands, or looking through field glasses. */
export function standing(how: 'mug' | 'glasses', dressed: Dressed): Shape {
  const c = new Clay()
  const { coat, legs, boots = '#2c241c' } = dressed
  for (const x of [-1, 1]) {
    c.skin([{ at: [x * 0.085, 0.94, 0], wide: 0.1, high: 0.115 }, { at: [x * 0.095, 0.7, 0.012], wide: 0.084, high: 0.095 }, { at: [x * 0.1, 0.47, 0.02], wide: 0.064, high: 0.07 }, { at: [x * 0.105, 0.3, 0.0], wide: 0.068, high: 0.075 }], legs, 8)
    c.skin([{ at: [x * 0.105, 0.36, 0], wide: 0.075, high: 0.08 }, { at: [x * 0.105, 0.12, -0.005], wide: 0.055, high: 0.062 }, { at: [x * 0.11, 0.06, 0.005], wide: 0.055, high: 0.068 }], boots, 8)
    c.skin([{ at: [x * 0.11, 0.045, -0.06], wide: 0.04, high: 0.042 }, { at: [x * 0.115, 0.05, 0.04], wide: 0.05, high: 0.05 }, { at: [x * 0.125, 0.035, 0.17], wide: 0.038, high: 0.032 }], boots, 7)
  }
  c.skin([{ at: [0, 0.8, 0], wide: 0.19, high: 0.14 }, { at: [0, 0.95, 0], wide: 0.185, high: 0.135 }, { at: [0, 1.12, 0.005], wide: 0.168, high: 0.122 }, { at: [0, 1.32, 0.008], wide: 0.2, high: 0.128 }, { at: [0, 1.44, -0.005], wide: 0.185, high: 0.1 }, { at: [0, 1.5, -0.02], wide: 0.075, high: 0.065 }], coat, 12)
  c.skin([{ at: [0, 1.47, -0.015], wide: 0.085, high: 0.08 }, { at: [0, 1.53, -0.02], wide: 0.072, high: 0.072 }], '#8a3b34', 9)
  if (how === 'mug') {
    arm(c, [-0.19, 1.42, 0], [-0.25, 1.15, 0.03], [-0.045, 1.2, 0.25], coat)
    arm(c, [0.19, 1.42, 0], [0.25, 1.15, 0.03], [0.05, 1.2, 0.25], coat)
    c.skin([{ at: [0, 1.17, 0.27], wide: 0.04, high: 0.04 }, { at: [0, 1.27, 0.27], wide: 0.042, high: 0.042 }], '#e9e4d8', 9)
  } else {
    arm(c, [-0.19, 1.42, 0], [-0.3, 1.27, 0.2], [-0.075, 1.63, 0.19], coat)
    arm(c, [0.19, 1.42, 0], [0.3, 1.27, 0.2], [0.075, 1.63, 0.19], coat)
    for (const x of [-0.035, 0.035]) c.skin([{ at: [x, 1.655, 0.12], wide: 0.02, high: 0.02 }, { at: [x, 1.655, 0.2], wide: 0.027, high: 0.027 }, { at: [x, 1.655, 0.27], wide: 0.034, high: 0.034 }], '#1c1a1a', 7)
  }
  head(c, [0, 1.66, 0.005], dressed, how === 'glasses' ? '#6b5d45' : undefined)
  return c.build()
}

/** Somebody at the breakfast table, turned towards the horses, with the paper forgotten on their knees. */
export function seated(dressed: Dressed): Shape {
  const c = new Clay()
  const { coat, legs } = dressed
  for (const x of [-1, 1]) {
    c.skin([{ at: [x * 0.09, 0.5, -0.05], wide: 0.1, high: 0.095 }, { at: [x * 0.1, 0.53, 0.2], wide: 0.085, high: 0.082 }, { at: [x * 0.1, 0.52, 0.4], wide: 0.067, high: 0.066 }], legs, 8)
    c.limbOf([x * 0.1, 0.51, 0.42], [x * 0.11, 0.08, 0.36 + x * 0.06], 0.063, 0.045, legs, 8)
    c.skin([{ at: [x * 0.11, 0.045, 0.3 + x * 0.06], wide: 0.04, high: 0.04 }, { at: [x * 0.11, 0.05, 0.4 + x * 0.06], wide: 0.047, high: 0.045 }, { at: [x * 0.115, 0.03, 0.52 + x * 0.06], wide: 0.035, high: 0.028 }], '#8f6a4a', 7)
  }
  c.skin([{ at: [0, 0.48, -0.08], wide: 0.19, high: 0.14 }, { at: [0, 0.66, -0.09], wide: 0.17, high: 0.125 }, { at: [0, 0.88, -0.07], wide: 0.195, high: 0.125 }, { at: [0, 1, -0.07], wide: 0.18, high: 0.1 }, { at: [0, 1.06, -0.07], wide: 0.072, high: 0.062 }], coat, 12)
  arm(c, [-0.18, 0.98, -0.07], [-0.27, 0.74, 0], [-0.12, 0.64, 0.24], coat)
  arm(c, [0.18, 0.98, -0.07], [0.28, 0.76, 0.06], [0.26, 0.82, 0.32], coat)
  c.sheet([[-0.24, 0.62, 0.12], [0.16, 0.62, 0.1], [0.14, 0.64, 0.42], [-0.26, 0.64, 0.44]], '#ded9cb')
  head(c, [0, 1.22, -0.05], dressed)
  return c.build()
}

/** A black labrador, sitting, with its ears up for the horses. */
export function labrador(): Shape {
  const c = new Clay()
  const black = '#1b191b'
  c.skin([{ at: [0, 0.16, -0.24], wide: 0.13, high: 0.12 }, { at: [0, 0.24, -0.18], wide: 0.165, high: 0.16 }, { at: [0, 0.38, -0.06], wide: 0.15, high: 0.15 }, { at: [0, 0.5, 0.04], wide: 0.13, high: 0.135 }, { at: [0, 0.62, 0.1], wide: 0.09, high: 0.1 }, { at: [0, 0.72, 0.13], wide: 0.075, high: 0.08 }], black, 10)
  c.skin([{ at: [0, 0.77, 0.06], wide: 0.06, high: 0.055 }, { at: [0, 0.785, 0.14], wide: 0.082, high: 0.078 }, { at: [0, 0.765, 0.21], wide: 0.06, high: 0.06 }, { at: [0, 0.745, 0.3], wide: 0.042, high: 0.04 }, { at: [0, 0.745, 0.35], wide: 0.03, high: 0.028 }], black, 9)
  for (const x of [-1, 1]) {
    c.skin([{ at: [x * 0.07, 0.82, 0.11], wide: 0.02, high: 0.035 }, { at: [x * 0.095, 0.77, 0.13], wide: 0.014, high: 0.04 }, { at: [x * 0.1, 0.71, 0.145], wide: 0.008, high: 0.02 }], black, 6)
    c.limbOf([x * 0.085, 0.42, 0.08], [x * 0.08, 0.05, 0.14], 0.055, 0.032, black, 7).ball([x * 0.08, 0.03, 0.17], [0.038, 0.03, 0.055], black, 6)
    c.ball([x * 0.14, 0.15, -0.12], [0.07, 0.13, 0.15], black, 8).ball([x * 0.15, 0.03, 0.04], [0.04, 0.03, 0.09], black, 6)
  }
  c.skin([{ at: [0, 0.06, -0.33], wide: 0.035, high: 0.035 }, { at: [0.05, 0.035, -0.5], wide: 0.03, high: 0.028 }, { at: [0.16, 0.025, -0.62], wide: 0.014, high: 0.014 }], black, 6)
  c.skin([{ at: [0, 0.645, 0.115], wide: 0.088, high: 0.096 }, { at: [0, 0.665, 0.12], wide: 0.086, high: 0.094 }], '#8a3b2c', 9)
  return c.build()
}

/** A sheep that grazes, for far off. */
export function sheep(): Shape {
  const c = new Clay()
  c.skin([{ at: [0, 0.6, -0.5], wide: 0.16, high: 0.18 }, { at: [0, 0.62, -0.2], wide: 0.27, high: 0.28 }, { at: [0, 0.62, 0.25], wide: 0.25, high: 0.27 }, { at: [0, 0.6, 0.48], wide: 0.13, high: 0.16 }], '#d3cab4', 6)
  c.limbOf([0, 0.6, 0.48], [0, 0.18, 0.72], 0.09, 0.05, '#3a3330', 4)
  for (const [x, z] of [[-0.13, -0.3], [0.13, -0.3], [-0.13, 0.3], [0.13, 0.3]]) c.limbOf([x, 0.45, z], [x, 0, z], 0.045, 0.035, '#3a3330', 3)
  return c.build()
}

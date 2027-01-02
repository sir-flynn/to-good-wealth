import type { Point } from '../../kit/building/Faces'
import type { Shape } from '../../kit/shape'
import { Clay } from './clay'

const [GREEN, DARK, CHROME, HIDE] = ['#1f3a2a', '#141413', '#b9b7b0', '#6e4128']

/** The trainer's old open car, of no make: a long bonnet, flowing wings, a folded hood, its nose towards v. Its paint by itself, and the rest. */
export function tourer(): { paint: Shape; rest: Shape } {
  const [p, r] = [new Clay(), new Clay()]
  // the body, as rings of boxes with soft corners would be: bonnet, scuttle, and a tub with low doors
  const shell = (rows: readonly (readonly [z: number, half: number, low: number, high: number])[], colour: string, to = p) => {
    for (let i = 1; i < rows.length; i++) {
      const [[z0, a0, l0, h0], [z1, a1, l1, h1]] = [rows[i - 1], rows[i]]
      const side = (x: number): Point[] => [[x * a0, l0, z0], [x * a1, l1, z1], [x * a1, h1 - 0.08, z1], [x * a0, h0 - 0.08, z0]]
      for (const x of [-1, 1]) {
        to.sheet(side(x), colour)
        to.sheet([[x * a0, h0 - 0.08, z0], [x * a1, h1 - 0.08, z1], [x * (a1 - 0.07), h1, z1], [x * (a0 - 0.07), h0, z0]], colour)
      }
    }
  }
  shell([[0.5, 0.56, 0.42, 1.02], [1, 0.47, 0.44, 1.0], [1.72, 0.36, 0.46, 0.95]], GREEN)
  p.sheet([[-0.49, 1.02, 0.5], [0.49, 1.02, 0.5], [0.4, 1, 1], [-0.4, 1, 1]], GREEN).sheet([[-0.4, 1, 1], [0.4, 1, 1], [0.29, 0.95, 1.72], [-0.29, 0.95, 1.72]], GREEN)
  shell([[-1.72, 0.55, 0.46, 0.86], [-1.5, 0.64, 0.4, 0.94], [-0.9, 0.68, 0.38, 0.95], [-0.2, 0.68, 0.38, 0.86], [0.2, 0.66, 0.38, 0.9], [0.5, 0.56, 0.42, 1.02]], GREEN)
  p.sheet([[-0.55, 0.46, -1.72], [0.55, 0.46, -1.72], [0.48, 0.86, -1.72], [-0.48, 0.86, -1.72]], GREEN)
  r.box([0, 0.36, 0], [1.1, 0.1, 3.3], DARK).sheet([[-0.6, 0.5, -1.5], [0.6, 0.5, -1.5], [0.6, 0.5, 0.45], [-0.6, 0.5, 0.45]], '#2a211b')
  // the grille in its bright shell, and two round lamps
  r.skin([{ at: [0, 0.68, 1.7], wide: 0.34, high: 0.3 }, { at: [0, 0.68, 1.78], wide: 0.33, high: 0.29 }], CHROME, 12).skin([{ at: [0, 0.68, 1.79], wide: 0.28, high: 0.24 }, { at: [0, 0.68, 1.8], wide: 0.27, high: 0.23 }], DARK, 12)
  for (const x of [-1, 1]) {
    r.ball([x * 0.46, 0.86, 1.66], [0.115, 0.115, 0.13], CHROME, 10).ball([x * 0.46, 0.86, 1.74], [0.1, 0.1, 0.07], '#f2ecd8', 9)
    // wings that sweep from wheel to wheel, with a step between
    const wing = (spots: readonly (readonly [number, number])[]) => p.skin(spots.map(([y, z]) => ({ at: [x * 0.72, y, z] as const, wide: 0.15, high: 0.032 })), GREEN, 7)
    wing([[0.48, 1.78], [0.72, 1.66], [0.8, 1.36], [0.72, 1.05], [0.5, 0.72], [0.34, 0.45], [0.31, 0], [0.33, -0.55]])
    wing([[0.38, -0.62], [0.66, -0.78], [0.8, -1.1], [0.77, -1.45], [0.56, -1.74], [0.46, -1.84]])
    for (const z of [1.32, -1.16]) {
      const wheel = (w: number, h: number, by: number, colour: string, sides: number) => r.skin([{ at: [x * (0.72 - by), 0.34, z], wide: w, high: h }, { at: [x * (0.72 + by), 0.34, z], wide: w, high: h }], colour, sides, [0, 1, 0])
      wheel(0.34, 0.34, 0.07, '#1b1a19', 14)
      wheel(0.23, 0.23, 0.078, '#8f8a7c', 12)
      wheel(0.07, 0.07, 0.11, CHROME, 7)
    }
    r.ball([x * 0.5, 0.6, -1.76], [0.035, 0.035, 0.02], '#7c1f1a', 5)
  }
  r.skin([{ at: [0, 0.66, -1.76], wide: 0.3, high: 0.3 }, { at: [0, 0.66, -1.9], wide: 0.3, high: 0.3 }], '#1b1a19', 14).skin([{ at: [0, 0.66, -1.9], wide: 0.18, high: 0.18 }, { at: [0, 0.66, -1.93], wide: 0.17, high: 0.17 }], GREEN, 10)
  // leather, a wheel, a windscreen folded up, and the hood down
  for (const [z, x] of [[-0.18, -0.31], [-0.18, 0.31], [-1.02, 0]] as const) {
    const wide = x ? 0.27 : 0.56
    r.skin([{ at: [x, 0.62, z - 0.14], wide, high: 0.1 }, { at: [x, 0.62, z + 0.28], wide: wide * 0.96, high: 0.08 }], HIDE, 9).skin([{ at: [x, 0.6, z - 0.14], wide, high: 0.08 }, { at: [x, 0.98, z - 0.25], wide: wide * 0.94, high: 0.06 }], HIDE, 9)
  }
  r.limbOf([0.3, 0.86, 0.38], [0.3, 0.98, 0.2], 0.018, 0.018, DARK, 5).skin([{ at: [0.3, 0.97, 0.215], wide: 0.18, high: 0.18 }, { at: [0.3, 0.985, 0.2], wide: 0.18, high: 0.18 }], '#2a1d15', 12)
  for (const [a, b] of [[[-0.55, 1, 0.5], [-0.52, 1.36, 0.42]], [[0.55, 1, 0.5], [0.52, 1.36, 0.42]], [[-0.52, 1.36, 0.42], [0.52, 1.36, 0.42]], [[-0.55, 1.02, 0.5], [0.55, 1.02, 0.5]]] as [Point, Point][]) r.limbOf(a, b, 0.016, 0.016, CHROME, 5)
  r.skin([{ at: [-0.6, 0.98, -1.5], wide: 0.16, high: 0.09 }, { at: [0, 1.02, -1.56], wide: 0.17, high: 0.1 }, { at: [0.6, 0.98, -1.5], wide: 0.16, high: 0.09 }], '#6e6650', 8, [0, 0, 1])
  return { paint: p.build(), rest: r.build() }
}

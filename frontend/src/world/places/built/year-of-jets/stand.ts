import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { mix, type Pencil, standing } from './draw'
import { DOOR, LENGTH } from './jet'
import { byJet, JET, PLUM } from './measures'
import { CAST, somebody } from './people'
import { tug } from './hangars'
import { spot } from './terminal'

// What stands round the jet: the truck that has filled her, three cases at the foot of the steps, a runner, cones, and those who see you off.

function wheels(pen: Pencil, axles: readonly number[], half: number, r: number, sides: number) {
  for (const z of axles) for (const side of [-1, 1]) {
    pen.turned('lead', [side * (half - 0.3), r, z], [side * half, r, z], [[0, 0], [r * 0.94, 0], [r, 0.05], [r, 0.25], [r * 0.9, 0.3], [r * 0.56, 0.3]], '#1b1b1d', sides)
    pen.turned('steel', [side * (half - 0.3), r, z], [side * half, r, z], [[r * 0.58, 0.29], [r * 0.42, 0.22], [r * 0.16, 0.25], [0, 0.27]], '#c3c6c8', sides)
  }
}

/** A small fuel truck, 6.6 m long, its nose towards z. */
function truck(pen: Pencil, fine: boolean) {
  const sides = fine ? 16 : 10
  const [BODY, TRIM] = ['#e2e0d9', '#3a3f45']
  pen.box('iron', [-0.45, 0.52, -3.2], [0.45, 0.78, 3], TRIM, '')
  wheels(pen, [-1.95, 2.05], 1.12, 0.44, sides)
  // the cab: a rounded box, with its glass let in all round
  pen.soft('gloss', [-1.1, 0.5, 1.15], [1.1, 1.52, 3.3], BODY, 0.16, fine ? 10 : 6)
  pen.soft('gloss', [-1.04, 1.1, 1.18], [1.04, 2.42, 3.12], BODY, 0.2, fine ? 10 : 6)
  const glass = (a: Point, b: Point, c: Point, d: Point) => pen.quad('gloss', a, b, c, d, '#151c22')
  pen.sheet('gloss', 8, 3, (a, b) => {
    const t = mix(-1.02, 1.02, a)
    return [t * 0.93, mix(1.42, 2.16, b), 3.16 - 0.16 * Math.abs(t) ** 5 - b * b * 0.07] as const
  }, '#151c22')
  glass([1.052, 1.4, 2.95], [1.052, 1.4, 1.75], [1.045, 2.12, 1.75], [1.045, 2.12, 2.8])
  glass([-1.052, 1.4, 1.75], [-1.052, 1.4, 2.95], [-1.045, 2.12, 2.8], [-1.045, 2.12, 1.75])
  for (const side of [-1, 1]) {
    pen.soft('glow', [side * 0.8 - 0.17, 0.86, 3.2], [side * 0.8 + 0.17, 1.04, 3.33], '#fff3d6', 0.4, 5)
    pen.soft('glow', [side * 0.9 - 0.11, 0.84, -3.3], [side * 0.9 + 0.11, 0.98, -3.2], '#c2281e', 0.4, 4)
    pen.bar('iron', [side * 1.05, 1.85, 3], [side * 1.3, 1.85, 3.08], 0.02, TRIM, 4)
    pen.soft('iron', [side * 1.3 - 0.09, 1.55, 3.02], [side * 1.3 + 0.09, 2.0, 3.12], TRIM, 0.35, 4)
  }
  pen.box('iron', [-0.72, 0.62, 3.26], [0.72, 0.8, 3.33], TRIM, '')
  pen.soft('glow', [-0.35, 2.4, 2.1], [0.35, 2.54, 2.35], '#f2a234', 0.4, 5)
  // the tank, with a band of plum, its ladder and the locker for the hose
  pen.turned('gloss', [0, 1.62, -3.1], [0, 1.62, 1], [[0, 0], [0.7, 0.03], [0.9, 0.14], [0.94, 0.3], [0.94, 3.75], [0.9, 3.9], [0.7, 4.02], [0, 4.05]], BODY, fine ? 26 : 14)
  pen.sheet('gloss', 2, 1, (a, b) => {
    const t = mix(-0.14, 0.14, a)
    return [Math.cos(t) * 0.95, 1.62 - Math.sin(t) * 0.95, mix(-2.8, 0.65, b)]
  }, PLUM, { flip: false })
  pen.sheet('gloss', 2, 1, (a, b) => {
    const t = mix(-0.14, 0.14, a)
    return [-Math.cos(t) * 0.95, 1.62 - Math.sin(t) * 0.95, mix(-2.8, 0.65, b)]
  }, PLUM, { flip: true })
  for (const z of [-2.2, -0.4]) pen.turned('steel', [0, 1.62, z], [0, 1.62, z + 0.06], [[0.95, 0], [0.965, 0.01], [0.965, 0.05], [0.95, 0.06]], '#b4b8bb', fine ? 26 : 14)
  pen.box('steel', [-1.08, 0.78, -2.95], [1.08, 1.02, 0.95], '#b9bcbe', '')
  pen.box('ribbed', [0.5, 0.5, -1.15], [1.1, 1.3, 0.75], '#b9bcbe', '')
  pen.turned('iron', [0.72, 1, -1.62], [1.12, 1, -1.62], [[0, 0], [0.4, 0], [0.4, 0.05], [0.24, 0.05], [0.24, 0.32], [0.4, 0.32], [0.4, 0.38], [0, 0.38]], '#8a2f2a', sides)
  for (const x of [-0.18, 0.18]) pen.bar('steel', [x, 0.9, -3.22], [x, 2.6, -3.1], 0.022, '#b9bcbe', 5)
  if (fine) for (let i = 0; i < 6; i++) pen.bar('steel', [-0.18, 1.05 + i * 0.27, -3.21], [0.18, 1.05 + i * 0.27, -3.21], 0.016, '#b9bcbe', 4)
}

function cone(pen: Pencil) {
  pen.box('painted', [-0.2, 0, -0.2], [0.2, 0.04, 0.2], '#c9561f')
  pen.turned('painted', [0, 0.04, 0], [0, 1, 0], [[0.145, 0], [0.108, 0.2]], '#d8622a', 12)
  pen.turned('painted', [0, 0.04, 0], [0, 1, 0], [[0.108, 0.2], [0.072, 0.4]], '#e4e2da', 12)
  pen.turned('painted', [0, 0.04, 0], [0, 1, 0], [[0.072, 0.4], [0.03, 0.62], [0, 0.63]], '#d8622a', 12)
}

/** A case of brown leather on its end, with straps, corners and a handle. */
function luggage(pen: Pencil, wide: number, high: number, deep: number) {
  const [LEATHER, STRAP] = ['#7a4a2c', '#4d2d1c']
  pen.soft('gloss', [-wide / 2, 0.03, -deep / 2], [wide / 2, high, deep / 2], LEATHER, 0.14, 8)
  for (const x of [-wide * 0.28, wide * 0.28]) pen.soft('gloss', [x - 0.025, 0.02, -deep / 2 - 0.008], [x + 0.025, high + 0.01, deep / 2 + 0.008], STRAP, 0.12, 6)
  pen.tube('gloss', [[-0.1, high - 0.01, 0], [-0.07, high + 0.055, 0], [0.07, high + 0.055, 0], [0.1, high - 0.01, 0]], [0.012, 0.014, 0.014, 0.012], STRAP, 6, 2)
  for (const x of [-wide * 0.28, wide * 0.28]) pen.box('gilt', [x - 0.02, high * 0.62, deep / 2], [x + 0.02, high * 0.7, deep / 2 + 0.02], '#cfa64c', '')
}

export function atTheJet({ k, whole, detail }: Work) {
  const jet = standing(k, JET.at, 0, JET.turn)
  const z = LENGTH / 2 - DOOR.aft
  const near = whole || detail.shadows !== false
  k.group = 'own runner'
  // it turns a little at the foot of the steps, towards where lunch is laid
  const runner = jet.within(3.3, 0, z, -0.36)
  runner.box('canvas', [0, 0.005, -0.62], [18.6, 0.03, 0.62], '#8c2029')
  for (const side of [-1, 1]) runner.box('canvas', [0, 0.006, side * 0.56 - 0.03], [18.6, 0.033, side * 0.56 + 0.03], '#b08a45')
  k.group = 'own cases'
  for (const [x, dz, turn, w, h, d] of [[4.3, -1.15, 1.35, 0.72, 0.52, 0.24], [4.75, -1.3, 1.5, 0.56, 0.4, 0.2], [5.25, -1.2, 1.2, 0.84, 0.6, 0.27]] as const) luggage(jet.within(x, 0, z + dz, turn), w, h, d)
  k.group = 'own truck'
  const [tx, tz, turn] = [9.2, -11.6, 2.5]
  truck(jet.within(tx, 0, tz, turn), whole)
  const reel: Point = [tx + Math.cos(turn) * 1.1 - Math.sin(turn) * 1.62, 0.7, tz - Math.sin(turn) * 1.1 - Math.cos(turn) * 1.62]
  jet.tube('iron', [reel, [reel[0] - 0.7, 0.05, reel[2] + 0.5], [8.6, 0.04, -6.4], [6.4, 0.04, -5.2], [5.9, 0.5, -4.1], [5.8, 1.8, -3.6]], [0.045, 0.045, 0.045, 0.045, 0.045, 0.045], '#26282b', 7, whole ? 7 : 4)
  k.group = 'own cones'
  for (const [x, at] of [[15.6, -7.6], [-15.6, -7.6], [0.6, 16.6], [0, -16.6], [12.8, -14.8]] as const) cone(jet.within(x, 0, at))
  for (const side of [-1, 1]) for (const dz of [-0.62, 0.62]) jet.box('painted', [side * 2.1 - 0.5, 0, -1.2 + dz - 0.09], [side * 2.1 + 0.5, 0.17, -1.2 + dz + 0.09], '#d3a92e') // chocks
  k.group = 'own tug'
  if (near) tug(standing(k, byJet(-6, 22), 0, 2.2))

  k.group = 'own people'
  const stands: readonly (readonly [Pencil, typeof CAST[keyof typeof CAST]])[] = [
    [jet.within(2.55, 0.86, z + 0.02, -Math.PI / 2), CAST.you],
    [jet.within(4.4, 0, z + 1.75, -0.1 - Math.PI * 0.42), CAST.pilot],
    [jet.within(1.24, DOOR.sill, z + 0.16, Math.PI / 2 - 0.3), CAST.attendant],
    [jet.within(4.6, 0, -8.4, -2.3), CAST.mechanic],
    ...(whole ? [[jet.within(7.6, 0, -8.9, 0.6), CAST.driver], [standing(k, spot(3, 5), 0, 2.6), CAST.waiter]] as const : []),
  ]
  for (const [pen, who] of stands.slice(0, near ? 6 : 3)) somebody(pen, who, whole)
}

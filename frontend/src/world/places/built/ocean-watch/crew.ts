import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Work } from '../kind'
import { along, BOAT, UPPER, WORK } from './measures'
import { fore, shareAt } from './hull'
import type { At, Solid } from '../../kit/building/Solid'

// Eight people, each doing something. Nobody in particular.

const [RUST, NAVY, LINEN] = ['#a2563a', '#2a3550', '#dcd8cc']
interface Hand { /** Ahead, up and to their left, in metres from between their feet. */ at: At; /** Which way the elbow points: out and down unless said. */ elbow?: At }
interface Person {
  at: At
  /** Degrees to starboard of the ship's own heading. */
  facing: number
  /** Degrees bent forward at the hips. */
  lean?: number
  left: Hand
  right: Hand
  /** How far the left foot is ahead of the right. */
  stride?: number
  top: string
  legs: string
  skin: string
  hair?: string
  helmet?: string
  tall?: number
  /** Degrees their head looks down. */
  nod?: number
}

const DOWN: { left: Hand; right: Hand } = { left: { at: [0.1, 0.86, 0.3] }, right: { at: [0.06, 0.86, -0.3] } }

function person(s: Solid, { at, facing, lean = 0, left, right, stride = 0.1, top, legs, skin, hair = '#3a2a20', helmet, tall = 1, nod = 0 }: Person, fine: boolean) {
  const turned = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -facing * Math.PI / 180)
  s.place = new Matrix4().compose(new Vector3(...at), turned, new Vector3(tall, tall, tall)) // x ahead, y up, z to their right
  const n = fine ? 12 : 5
  const bend = lean * Math.PI / 180
  const hip: At = [-0.12 * Math.sin(bend), 0.9, 0]
  /** From the hips, leaning with the body. */
  const body = (x: number, y: number, z: number): At => [hip[0] + x * Math.cos(bend) + y * Math.sin(bend), hip[1] + y * Math.cos(bend) - x * Math.sin(bend), z]
  const cloth = (line: At[], r: number | [number, number], colour: string) => s.pipe('skin', line, r, colour, n)
  for (const way of [1, -1]) {
    const foot = -way * stride / 2
    const knee: At = [(hip[0] + foot) / 2 + 0.07, 0.48, way * 0.11]
    cloth([[hip[0], 0.9, way * 0.095], knee], [0.098, 0.075], legs)
    cloth([knee, [foot - 0.01, 0.13, way * 0.12]], [0.075, 0.062], legs)
    s.ball('skin', knee, [0.076, 0.08, 0.076], legs, n)
    s.pipe('skin', [[foot - 0.01, 0.2, way * 0.12], [foot - 0.01, 0.05, way * 0.12]], [0.07, 0.066], '#22211f', n)
    s.ball('skin', [foot + 0.07, 0.05, way * 0.125], [0.155, 0.06, 0.062], '#22211f', n)
  }
  // the body, widest at the shoulders
  const girth: [y: number, wide: number, deep: number][] = [[-0.13, 0.178, 0.142], [0.02, 0.172, 0.13], [0.2, 0.155, 0.11], [0.36, 0.185, 0.125], [0.47, 0.205, 0.118], [0.545, 0.16, 0.09], [0.585, 0.065, 0.06]]
  s.skin('skin', n + 3, girth.length * 2 - 2, (a, t) => {
    const k = Math.min(girth.length - 1.001, t * (girth.length - 1))
    const i = Math.floor(k)
    const [p, q] = [girth[i], girth[i + 1]]
    const [y, wide, deep] = [0, 1, 2].map((each) => p[each] + (q[each] - p[each]) * (k - i))
    return body(Math.cos(a * Math.PI * 2) * deep, y, -Math.sin(a * Math.PI * 2) * wide)
  }, top)
  s.ball('skin', body(0, -0.09, 0), [0.115, 0.1, 0.15], legs, n)
  for (const [way, { at: hand, elbow = [-0.35, -0.75, -way * 0.55] }] of [[-1, left], [1, right]] as const) {
    const to = new Vector3(hand[0], hand[1], -hand[2])
    const from = new Vector3(...body(0, 0.485, way * 0.19))
    const [upper, lower] = [0.29, 0.27]
    const reach = to.clone().sub(from)
    const far = Math.min(reach.length(), upper + lower - 0.005)
    reach.normalize()
    to.copy(from).addScaledVector(reach, far)
    const out = new Vector3(elbow[0], elbow[1], -elbow[2])
    out.addScaledVector(reach, -out.dot(reach)).normalize()
    const near = (upper ** 2 - lower ** 2 + far ** 2) / (2 * far)
    const joint = from.clone().addScaledVector(reach, near).addScaledVector(out, Math.sqrt(Math.max(0, upper ** 2 - near ** 2)))
    const [a, b, c] = [from, joint, to].map((v) => v.toArray() as unknown as At)
    s.ball('skin', a, [0.066, 0.066, 0.066], top, n)
    cloth([a, b], [0.062, 0.05], top)
    s.ball('skin', b, [0.05, 0.05, 0.05], top, n)
    cloth([b, c], [0.05, 0.037], top)
    s.ball('skin', c, [0.05, 0.05, 0.042], skin, n)
  }
  const down = bend * 0.7 + nod * Math.PI / 180
  const neck = body(0.015, 0.6, 0)
  const head = (x: number, y: number, z: number): At => [neck[0] + x * Math.cos(down) + y * Math.sin(down), neck[1] + y * Math.cos(down) - x * Math.sin(down), z]
  s.pipe('skin', [body(0, 0.55, 0), head(0.01, 0.08, 0)], 0.052, skin, n)
  s.ball('skin', head(0.025, 0.17, 0), [0.1, 0.128, 0.082], skin, n + 2)
  s.ball('skin', head(0.125, 0.155, 0), [0.022, 0.025, 0.016], skin, 5)
  if (helmet) {
    s.ball('skin', head(0.01, 0.215, 0), [0.135, 0.115, 0.115], helmet, n + 2)
    s.ball('skin', head(0.075, 0.2, 0), [0.11, 0.018, 0.1], helmet, n + 2)
  } else s.ball('skin', head(-0.012, 0.198, 0), [0.108, 0.118, 0.094], hair, n + 2)
  s.place = new Matrix4()
}

export function crew(work: Work, s: Solid) {
  const fine = work.detail.mouldings
  const [FAIR, TAN, DEEP, PALE] = ['#c89a7a', '#a87856', '#6b4632', '#d8ac8c']
  const each = (who: Person) => person(s, who, fine)
  // you, with a long brush, looking up from it at what has just breathed
  const you: At = [along(4.75), WORK + 0.035, 2.5]
  each({ at: you, facing: 128, lean: 20, left: { at: [0.5, 1.0, 0.1] }, right: { at: [0.24, 1.22, -0.16], elbow: [-0.7, 0, -0.8] }, stride: 0.42, top: LINEN, legs: NAVY, skin: FAIR, hair: '#5a3a24', nod: -12 })
  const turn = 128 * Math.PI / 180
  const from = (ahead: number, up: number, left: number): At => [you[0] + Math.cos(turn) * ahead + Math.sin(turn) * left, you[1] + up, you[2] + Math.sin(turn) * ahead - Math.cos(turn) * left]
  s.pipe('paintwork', [from(0.02, 1.43, -0.34), from(1.42, 0.13, 0.52)], 0.019, '#c9a468', 6)
  const [broom, aside] = [from(1.46, 0.1, 0.54), [Math.sin(turn) * 0.24, 0, -Math.cos(turn) * 0.24]]
  s.pipe('paintwork', [[broom[0] - aside[0], broom[1], broom[2] - aside[2]], [broom[0] + aside[0], broom[1], broom[2] + aside[2]]], 0.045, '#8a5f36', 6)
  s.pipe('paintwork', [[broom[0] - aside[0], broom[1] - 0.07, broom[2] - aside[2]], [broom[0] + aside[0], broom[1] - 0.07, broom[2] + aside[2]]], 0.05, '#e0d6b4', 6)
  // one points, one writes it down, one leans out to see
  each({ at: [along(9.9), WORK + 0.035, 4.45], facing: 78, lean: 8, left: { at: [0.3, 1.02, 0.24] }, right: { at: [0.62, 1.34, -0.2] }, top: RUST, legs: RUST, skin: TAN, hair: '#17130f' })
  each({ at: [along(11.3), WORK + 0.035, 4.4], facing: 96, lean: 24, left: { at: [0.5, 0.98, 0.26] }, right: { at: [0.5, 0.98, -0.26] }, top: NAVY, legs: '#4a4a48', skin: PALE, hair: '#a5702f', tall: 0.95 })
  // somebody at the crane, arm up to say how far
  each({ at: [along(13.5), WORK + 0.035, 4.2], facing: 150, left: { at: [0.16, 1.9, 0.3], elbow: [0, 0, 1] }, right: DOWN.right, stride: 0.2, top: RUST, legs: NAVY, skin: FAIR, helmet: '#b3271e', nod: -14 })
  if (!fine) return
  const notes: At = [along(8.5), WORK + 0.035, 4.25]
  each({ at: notes, facing: 62, left: { at: [0.33, 1.14, 0.06] }, right: { at: [0.34, 1.2, -0.06] }, top: LINEN, legs: '#54503f', skin: DEEP, hair: '#14100d', nod: 24, tall: 0.97 })
  s.box('paintwork', [notes[0] + 0.1, WORK + 1.17, notes[2] + 0.28], [notes[0] + 0.3, WORK + 1.19, notes[2] + 0.5], '#efe9d8')
  each({ at: [along(24.4), BOAT, 4.62], facing: 104, lean: 14, left: { at: [0.3, 1.05, 0.24] }, right: { at: [0.3, 1.05, -0.24] }, top: RUST, legs: NAVY, skin: TAN, hair: '#2a1c14' })
  each({ at: [along(28.1), UPPER, 4.2], facing: 120, left: { at: [0.2, 1.5, 0.1], elbow: [0, -0.5, 1] }, right: { at: [0.2, 1.5, -0.1], elbow: [0, -0.5, -1] }, top: NAVY, legs: NAVY, skin: PALE, tall: 1.02 }) // with glasses at the eyes
  s.pipe('paintwork', [[along(28.1) - 0.1, UPPER + 1.67, 4.38], [along(28.1) - 0.2, UPPER + 1.67, 4.54]], 0.06, '#17191b', 6)
  const u = along(42)
  each({ at: [u, fore(shareAt(u, 5.6)), 1.9], facing: 100, left: { at: [0.3, 1.0, 0.25] }, right: DOWN.right, stride: 0.24, top: LINEN, legs: RUST, skin: DEEP, hair: '#14100d' })
}

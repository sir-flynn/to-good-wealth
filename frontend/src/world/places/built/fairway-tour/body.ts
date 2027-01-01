import { Color, Vector3 } from 'three'
import { shapeOf, type Shape, values } from '../../kit/shape'

// Bodies from tubes and balls: whoever plays, with folds in their clothes, and plainer ones for those who look on.

export type Joint = readonly [x: number, y: number, z: number]
export type Tone = string
const mid = (a: number, b: number, t = 0.5) => a + (b - a) * t
const between = (a: Joint, b: Joint, t = 0.5): Joint => [mid(a[0], b[0], t), mid(a[1], b[1], t), mid(a[2], b[2], t)]

/** A soft body: tubes round bones and balls, each in a colour of its own, smooth all round. What is cloth has folds, see `dressed` in cloth.ts. */
export class Body {
  readonly position: number[] = []
  readonly normal: number[] = []
  readonly color: number[] = []
  readonly soft: number[] = []
  constructor(readonly sides: number) {}

  private face(a: Vector3, b: Vector3, c: Vector3, na: Vector3, nb: Vector3, nc: Vector3, tone: Color, soft: number) {
    for (const [p, n] of [[a, na], [b, nb], [c, nc]]) {
      this.position.push(p.x, p.y, p.z)
      this.normal.push(n.x, n.y, n.z)
      this.color.push(tone.r, tone.g, tone.b)
      this.soft.push(soft)
    }
  }

  /** Rings along a line of joints: how wide each is, and how deep for its width. */
  tube(joints: readonly Joint[], wide: readonly number[], colour: Tone, flat = 1, across: Joint = [1, 0, 0], soft = 0, N = this.sides) {
    const tone = new Color(colour)
    const spots = joints.map((each) => new Vector3(...each))
    const rings = spots.map((spot, i) => {
      const way = spots[Math.min(i + 1, spots.length - 1)].clone().sub(spots[Math.max(i - 1, 0)]).normalize()
      const side = new Vector3(...across).addScaledVector(way, -way.dot(new Vector3(...across))).normalize()
      const front = new Vector3().crossVectors(way, side)
      return Array.from({ length: N + 1 }, (_, n) => {
        const t = n / N * Math.PI * 2
        const out = side.clone().multiplyScalar(Math.cos(t)).addScaledVector(front, Math.sin(t) * flat)
        return [spot.clone().addScaledVector(out, wide[i]), side.clone().multiplyScalar(Math.cos(t) * flat).addScaledVector(front, Math.sin(t)).normalize()] as const
      })
    })
    for (let i = 0; i + 1 < rings.length; i++) for (let n = 0; n < N; n++) {
      const [[a, na], [b, nb], [c, nc], [d, nd]] = [rings[i][n], rings[i][n + 1], rings[i + 1][n + 1], rings[i + 1][n]]
      this.face(a, b, c, na, nb, nc, tone, soft)
      this.face(a, c, d, na, nc, nd, tone, soft)
    }
  }

  ball([x, y, z]: Joint, [a, b, c]: Joint, colour: Tone, from = 0, to = Math.PI, N = this.sides, M = Math.max(3, Math.round(N * 0.6))) {
    const tone = new Color(colour)
    const at = (i: number, j: number) => {
      const [t, p] = [i / N * Math.PI * 2, from + (to - from) * j / M]
      const n = new Vector3(Math.sin(p) * Math.cos(t), Math.cos(p), -Math.sin(p) * Math.sin(t))
      return [new Vector3(x + n.x * a, y + n.y * b, z + n.z * c), new Vector3(n.x / a, n.y / b, n.z / c).normalize()] as const
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const [[p, np], [q, nq], [r, nr], [s, ns]] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]
      if (j < M - 1 || to < 3) this.face(p, q, r, np, nq, nr, tone, 0)
      if (j || from) this.face(p, r, s, np, nr, ns, tone, 0)
    }
  }

  shape = (): Shape => shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3), soft: values(this.soft, 1) })
}

export interface Dress { top: Tone; legs: Tone; cap?: Tone; skin?: Tone; hair?: Tone; shoes?: Tone; /** A second colour: a collar, and a stripe over the chest. */ trim?: Tone; /** A wind jacket that stands off and reaches lower. */ jacket?: boolean; skirt?: boolean }
/** Somebody who faces z, by the height and place of their hips, the lean of their back, and where hands and feet are. Knees and elbows find their own way. */
export interface Pose { hip?: readonly [y: number, z: number]; lean?: number; left?: Joint; right?: Joint; feet?: readonly [left: Joint, right: Joint]; /** How far the head is turned aside, and bowed. */ turn?: number; bow?: number; /** Which way the shoulders turn. */ twist?: number }

/** Where a limb of two bones bends, given the way it bends to. */
function bend(a: Joint, b: Joint, one: number, two: number, way: Joint): Joint {
  const line = new Vector3(...b).sub(new Vector3(...a))
  const far = Math.min(line.length(), one + two - 0.004)
  line.normalize()
  const along = (one * one - two * two + far * far) / (2 * far)
  const out = new Vector3(...way).addScaledVector(line, -line.dot(new Vector3(...way))).normalize().multiplyScalar(Math.sqrt(Math.max(0, one * one - along * along)))
  const spot = new Vector3(...a).addScaledVector(line, along).add(out)
  return [spot.x, spot.y, spot.z]
}

const STAND: readonly [Joint, Joint] = [[0.12, 0.07, 0.05], [-0.12, 0.07, -0.04]]

/** Somebody 1.76 m tall. `plain` has a third of the faces, for those who are seen in a crowd. */
export function figure(sides: number, { top, legs, cap, skin = '#c99674', hair = '#4a3526', shoes = '#e6e1d4', trim, jacket, skirt }: Dress, { hip = [0.94, 0], lean = 0, left = [0.27, 0.86, 0.1], right = [-0.27, 0.86, 0.1], feet = STAND, turn = 0, bow = 0, twist = 0 }: Pose = {}, plain = false): Body {
  const body = new Body(sides)
  const [hy, hz] = hip
  const up = (h: number, out = 0, aside = 0): Joint => {
    const t = twist * Math.min(1, Math.max(0, h) / 0.45)
    const [x, z] = [aside * Math.cos(t) + out * Math.sin(t), out * Math.cos(t) - aside * Math.sin(t)]
    return [x, hy + Math.cos(lean) * h - Math.sin(lean) * z, hz + Math.sin(lean) * h + Math.cos(lean) * z]
  }
  const across = (h: number): Joint => {
    const [a, b] = [up(h, 0, 1), up(h)]
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  }
  const sits = hy < 0.7
  const hem = sits ? -0.06 : jacket ? -0.15 : -0.09
  const loose = jacket ? 1.1 : 1
  const spine: [number, number][] = plain ? [[hem, 0.205], [0.1, 0.172], [0.36, 0.194], [0.47, 0.168], [0.55, 0.066]] : [[hem - 0.005, 0.18], [hem, 0.207], [0.02, 0.192], [0.14, 0.17], [0.3, 0.186], [0.4, 0.196], [0.47, 0.172], [0.515, 0.115], [0.55, 0.07]]
  body.tube(spine.map(([h]) => up(h, h > 0.45 ? -0.01 : 0)), spine.map(([h, w]) => w * (h < 0.4 ? loose : 1)), top, 0.7, across(0.45), 1)
  if (!sits || !plain) body.tube([up(hem - 0.08), up(hem + 0.03)], [0.18, 0.18], legs, 0.68, [1, 0, 0], 1)
  if (trim && !plain) {
    body.tube([up(0.525, 0.005), up(0.575, 0.012)], [0.088, 0.072], trim, 0.9)
    body.tube([up(0.25), up(0.33)], [0.187 * loose + 0.004, 0.191 * loose + 0.004], trim, 0.7, across(0.3), 1)
  }
  for (const [n, side] of [[0, 1], [1, -1]] as const) {
    const foot = feet[n]
    const thigh: Joint = [side * 0.09, hy - 0.02, hz]
    const knee = bend(thigh, foot, 0.45, 0.44, [side * (sits ? 0.35 : 0.12), sits ? 0.8 : 0.1, 1])
    if (skirt && !sits) body.tube([[foot[0] * 0.8, 0.32, foot[2]], [foot[0], 0.06, foot[2]]], [0.05, 0.036], skin)
    else body.tube(plain ? [thigh, knee, foot] : [thigh, between(thigh, knee), knee, between(knee, foot, 0.5), between(knee, foot, 0.93), foot], plain ? [0.1, 0.075, 0.062] : [0.1, 0.086, 0.07, 0.068, 0.07, 0.064], legs, 1, [1, 0, 0], 1)
    // a shoe lies along the ground, or on its toe where the heel is up
    const heel = foot[1] - 0.07
    const toe: Joint = [foot[0] + side * 0.03, 0.025 + heel * 0.15, foot[2] + 0.17]
    body.tube(plain ? [[foot[0], 0.05 + heel, foot[2] - 0.07], toe] : [[foot[0], 0.05 + heel, foot[2] - 0.085], [foot[0], 0.05 + heel, foot[2] - 0.05], [foot[0], 0.055 + heel * 0.8, foot[2] + 0.05], toe, [toe[0], toe[1] - 0.005, toe[2] + 0.04]], plain ? [0.05, 0.035] : [0.025, 0.046, 0.05, 0.044, 0.014], shoes, 0.72)
    const from = up(0.455, -0.005, side * 0.186)
    const hand = side > 0 ? left : right
    const elbow = bend(from, hand, 0.3, 0.3, [side * 0.55, -0.7, -0.45])
    if (plain) body.tube([from, elbow, hand], [0.076, 0.054, 0.04], top, 1, [1, 0, 0.1], 1, 5)
    else {
      const wrist = between(elbow, hand, 0.86)
      body.ball(from, [0.076, 0.08, 0.074], top)
      body.tube([from, between(from, elbow), elbow, between(elbow, wrist), wrist], [0.074, 0.064, 0.056 * loose, 0.052 * loose, 0.045], top, 1, [1, 0, 0.1], 1)
      body.tube([between(elbow, hand, 0.84), hand], [0.034, 0.034], skin)
      body.ball([hand[0], hand[1] - 0.01, hand[2] + 0.01], [0.04, 0.05, 0.045], skin)
    }
  }
  if (skirt) body.tube([up(-0.02), up(-0.3), up(-0.58)].map((each): Joint => (sits ? each : [each[0], each[1], hz])), [0.17, 0.215, 0.26], legs, 0.8, [1, 0, 0], 1)
  const chin = up(0.545)
  const nod = lean * 0.55 + bow
  const head: Joint = [chin[0], chin[1] + 0.148 * Math.cos(nod * 0.8), chin[2] + 0.148 * Math.sin(nod * 0.8) + 0.025]
  /** From the middle of the head: aside, up, and out to where it looks. */
  const on = (x: number, y: number, z: number): Joint => {
    const [b, c] = [y * Math.cos(nod) - z * Math.sin(nod), y * Math.sin(nod) + z * Math.cos(nod)]
    return [head[0] + x * Math.cos(turn) + c * Math.sin(turn), head[1] + b, head[2] - x * Math.sin(turn) + c * Math.cos(turn)]
  }
  body.tube([chin, between(chin, head, 0.7)], [0.056, 0.052], skin)
  body.ball(head, [0.084, 0.118, 0.1], skin, 0, Math.PI, plain ? 6 : sides, plain ? 4 : undefined)
  const back = on(0, 0.02, -0.018)
  if (!cap || !plain) body.ball(back, [0.093, 0.118, 0.105], hair, 0, 1.62, plain ? 6 : sides, 3)
  if (!plain) {
    body.tube([on(0, -0.045, 0.04), on(0, -0.085, 0.058)], [0.062, 0.03], skin) // a jaw, a nose, ears, and shade under the brow
    body.tube([on(0, 0.02, 0.088), on(0, -0.022, 0.114), on(0, -0.032, 0.092)], [0.009, 0.016, 0.01], skin, 1, [1, 0, 0], 0, 5)
    for (const side of [-1, 1]) {
      body.ball(on(side * 0.082, -0.008, 0), [0.016, 0.032, 0.02], skin, 0, Math.PI, 5)
      body.ball(on(side * 0.031, 0.014, 0.084), [0.013, 0.008, 0.01], '#4a382c', 0, Math.PI, 5)
    }
    body.tube([on(-0.026, -0.058, 0.088), on(0.026, -0.058, 0.088)], [0.006, 0.006], '#94584a', 1, [0, 1, 0], 0, 4)
  }
  if (cap) {
    body.ball(on(0, 0.036, -0.008), [0.097, 0.096, 0.11], cap, 0, 1.52, plain ? 6 : sides, plain ? 2 : 4)
    const peak = [on(0, 0.045, 0.06), on(0, 0.042, 0.13), on(0, 0.03, 0.185)]
    body.tube(plain ? [peak[0], peak[2]] : peak, plain ? [0.085, 0.045] : [0.088, 0.08, 0.035], cap, 0.13, on(1, 0, 0).map((each, i) => each - head[i]) as unknown as Joint)
  }
  return body
}

/** The least that is still somebody, for the smallest screens: a back, legs, a head and a cap. */
export function speck({ top, legs, cap, skin = '#c99674', hair = '#4a3526' }: Dress, { hip = [0.94, 0], lean = 0, feet = STAND }: Pose): Body {
  const body = new Body(4)
  const [y, z] = hip
  const up = (h: number): Joint => [0, y + Math.cos(lean) * h, z + Math.sin(lean) * h]
  body.tube([up(-0.06), up(0.4), up(0.54)], [0.2, 0.24, 0.07], top, 0.62)
  const foot = between(feet[0], feet[1])
  const low: Joint = [0, foot[1] - 0.05, foot[2]]
  body.tube(y > 0.7 ? [up(0), low] : [up(0.02), [0, y + 0.3, mid(z, foot[2], 0.6)], low], y > 0.7 ? [0.17, 0.11] : [0.15, 0.13, 0.1], legs, 0.7)
  body.ball(up(0.69), [0.09, 0.12, 0.1], skin, 0, Math.PI, 4, 2)
  body.ball([0, up(0.71)[1], up(0.71)[2] - 0.015], [0.1, 0.12, 0.11], cap ?? hair, 0, 1.5, 4, 1)
  return body
}

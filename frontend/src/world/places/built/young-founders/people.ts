import { Color, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { type Shape, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'

// The pupils, who run everything here, and a few of their visitors. Bodies, limbs and heads are drawn round their own bones and lit as the
// round things they are. They face the way v grows. Nobody in particular.

/** A place on a limb: its middle, and half its width across and fore and aft. */
type Ring = readonly [x: number, y: number, z: number, wide: number, deep: number]

/** Skin and cloth drawn over rings. Anything else that is round and bent can be made of it too. */
export class Body {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly colour: number[] = []
  private readonly index: number[] = []
  constructor(private readonly sides: number) {}

  private corner(at: Vector3, out: Vector3, { r, g, b }: Color) {
    this.position.push(at.x, at.y, at.z)
    this.normal.push(out.x, out.y, out.z)
    this.colour.push(r, g, b)
    return this.position.length / 3 - 1
  }

  limb(rings: readonly Ring[], colour: string, sides = this.sides) {
    const tone = new Color(colour)
    const [across, fore, way, out, at, before] = Array.from({ length: 6 }, () => new Vector3())
    const middle = (i: number, to: Vector3) => to.set(rings[i][0], rings[i][1], rings[i][2])
    const first = this.position.length / 3
    rings.forEach(([, , , wide, deep], i) => {
      const [next, last] = [rings[Math.min(i + 1, rings.length - 1)], rings[Math.max(0, i - 1)]]
      way.set(next[0] - last[0], next[1] - last[1], next[2] - last[2]).normalize()
      fore.crossVectors(way, across.set(1, 0, 0))
      if (fore.lengthSq() < 0.02) fore.set(0, 0, 1)
      fore.normalize()
      across.crossVectors(fore, way)
      const slope = (last[3] + last[4] - next[3] - next[4]) / 2 / (before.set(next[0] - last[0], next[1] - last[1], next[2] - last[2]).length() || 1)
      for (let n = 0; n < sides; n++) {
        const a = n / sides * Math.PI * 2
        middle(i, at).addScaledVector(across, Math.sin(a) * wide).addScaledVector(fore, Math.cos(a) * deep)
        out.set(0, 0, 0).addScaledVector(across, Math.sin(a) / Math.max(wide, 0.01)).addScaledVector(fore, Math.cos(a) / Math.max(deep, 0.01)).normalize().addScaledVector(way, slope).normalize()
        this.corner(at, out, tone)
      }
    })
    for (let i = 0; i + 1 < rings.length; i++) for (let n = 0; n < sides; n++) {
      const [a, b] = [first + i * sides + n, first + i * sides + (n + 1) % sides]
      this.index.push(a, a + sides, b, b, a + sides, b + sides)
    }
    for (const [i, end] of [[0, -1], [rings.length - 1, 1]] as const) {
      const from = first + i * sides
      for (let n = 1; n + 1 < sides; n++) this.index.push(...(end < 0 ? [from, from + n, from + n + 1] : [from, from + n + 1, from + n]))
    }
  }

  /** A flat piece seen from before. */
  patch(corners: readonly Point[], colour: string) {
    const tone = new Color(colour)
    const at = corners.map(([x, y, z]) => this.corner(new Vector3(x, y, z), new Vector3(x * 2, 0.1, 1).normalize(), tone))
    for (let i = 2; i < at.length; i++) this.index.push(at[0], at[i - 1], at[i])
  }

  shape = (): Shape => shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.colour, 3) }, this.index)
}

type Arm = readonly [elbow: Point, hand: Point]
const DOWN: Arm = [[0.24, 1.15, -0.03], [0.215, 0.9, 0.06]]
/** The arm on the side where x grows, and the other as in a mirror. */
const ARMS = {
  stand: [DOWN, [[0.25, 1.15, -0.05], [0.13, 1.02, 0.17]]],
  folded: [[[0.25, 1.16, 0.02], [-0.03, 1.17, 0.19]], [[0.25, 1.14, 0.02], [-0.02, 1.12, 0.2]]],
  slip: [[[0.29, 1.56, 0.07], [0.25, 1.85, 0.13]], DOWN],
  both: [[[0.3, 1.56, 0.06], [0.31, 1.84, 0.12]], [[0.3, 1.5, 0.1], [0.28, 1.78, 0.2]]],
  point: [[[0.36, 1.33, 0.05], [0.58, 1.46, 0.1]], [[0.25, 1.15, 0.02], [0.14, 1.08, 0.2]]],
  serve: [[[0.24, 1.17, 0.1], [0.16, 1.05, 0.34]], [[0.24, 1.17, 0.08], [0.17, 1.08, 0.3]]],
  walk: [[[0.25, 1.17, 0.08], [0.22, 0.97, 0.22]], [[0.25, 1.17, -0.11], [0.23, 0.93, -0.09]]],
  sit: [[[0.24, 1.15, 0.05], [0.14, 0.98, 0.27]], [[0.24, 1.15, 0.05], [0.12, 0.98, 0.28]]],
} satisfies Record<string, readonly [Arm, Arm]>
export type Pose = keyof typeof ARMS

interface Looks { skin: string; hair: string; top: string; legs: string; /** Long hair, short hair, a bun or a headscarf. */ head: 'long' | 'short' | 'bun' | 'scarf'; skirt: boolean; hood: boolean; apron?: string; coat: boolean; pose: Pose; sides: number; slip: boolean }

/** Somebody 1.78 m tall, in everyday clothes. */
function somebody({ skin, hair, top, legs, head, skirt, hood, apron, coat, pose, sides, slip }: Looks): Shape {
  const body = new Body(sides)
  const few = Math.max(5, sides - 3)
  const fine = sides > 6
  const sitting = pose === 'sit'
  const drop = sitting ? 0.36 : 0 // sitting, all above the hips is lower
  const stride = pose === 'walk' ? 0.17 : 0.02
  for (const side of [-1, 1]) {
    const z = side * stride
    if (sitting) {
      body.limb([[side * 0.09, 0.56, 0, 0.1, 0.1], [side * 0.1, 0.55, 0.22, 0.083, 0.08], [side * 0.1, 0.52, 0.42, 0.068, 0.07], [side * 0.1, 0.44, 0.47, 0.062, 0.066], [side * 0.1, 0.07, 0.43, 0.05, 0.055]], legs, few)
      body.limb([[side * 0.1, 0.045, 0.36, 0.04, 0.035], [side * 0.1, 0.05, 0.45, 0.05, 0.045], [side * 0.105, 0.035, 0.6, 0.042, 0.03]], '#dedbd2', 5)
      continue
    }
    body.limb([[side * 0.1, 0.06, z - 0.02, skirt ? 0.042 : 0.058, skirt ? 0.045 : 0.062], [side * 0.1, 0.46, z * 0.6 + 0.02, skirt ? 0.056 : 0.07, skirt ? 0.06 : 0.076], [side * 0.078, 0.95, 0, 0.088, 0.1]], legs, few)
    body.limb([[side * 0.105, 0.05, z - 0.08, 0.036, 0.034], [side * 0.105, 0.055, z, 0.05, 0.048], [side * 0.11, 0.035, z + 0.15, 0.044, 0.032]], side * stride > 0.1 ? '#dedbd2' : '#d4d0c6', 5)
  }
  if (skirt && !sitting) body.limb([[0, 0.5, 0.005, 0.205, 0.17], [0, 0.72, 0, 0.19, 0.155], [0, 0.96, 0, 0.16, 0.122]], '#2b3040', sides + 1)
  const down = (rings: readonly Ring[]): Ring[] => rings.map(([x, y, z, w, d]) => [x, y - drop, z, w, d])
  body.limb(down([...(coat ? [[0, 0.62, -0.01, 0.215, 0.165] as Ring] : []), [0, coat ? 0.8 : 0.84, 0, 0.198, 0.15], [0, 0.97, 0, 0.184, 0.14], [0, 1.1, 0.004, 0.168, 0.124], [0, 1.28, 0.006, 0.186, 0.13], [0, 1.385, 0, 0.19, 0.116], [0, 1.44, -0.006, 0.158, 0.098], [0, 1.48, -0.01, 0.108, 0.08], [0, 1.52, -0.005, 0.064, 0.066]]), top, sides + 1)
  if (apron) body.patch([[-0.15, 0.62, 0.15], [0.15, 0.62, 0.15], [0.165, 1.02, 0.142], [0.1, 1.32, 0.144], [-0.1, 1.32, 0.144], [-0.165, 1.02, 0.142]], apron)
  if (hood) body.limb(down([[0, 1.4, -0.08, 0.12, 0.05], [0, 1.47, -0.1, 0.13, 0.065], [0, 1.54, -0.085, 0.095, 0.045]]), top, few)
  body.limb(down([[0, 1.46, 0, 0.05, 0.052], [0, 1.6, 0.008, 0.05, 0.052]]), skin, few)
  ARMS[pose].forEach(([elbow, hand], i) => {
    const side = i ? -1 : 1
    const at = ([x, y, z]: Point): Point => [x * side, y - drop, z]
    const shoulder: Point = [side * 0.19, 1.41 - drop, -0.005]
    const [e, h] = [at(elbow), at(hand)]
    const mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
    const ring = (p: Point, r: number): Ring => [...p, r, r]
    body.limb([ring([shoulder[0] * 0.84, shoulder[1] + 0.026, shoulder[2]], 0.04), ring(shoulder, 0.06), ring(mix(shoulder, e, 0.5), 0.055), ring(e, 0.049), ring(mix(e, h, 0.5), 0.044), ring(mix(e, h, 0.9), 0.037)], top, few)
    body.limb([ring(mix(e, h, 0.9), 0.026), ring(h, 0.039), ring(mix(e, h, 1.2), 0.024)], skin, 5)
    if (slip && !i) { // a paper slip, held up
      const [x, y, z] = mix(e, h, 1.18)
      for (const way of [1, -1]) body.patch([[x - 0.05 * way, y - 0.02, z + way * 0.003], [x + 0.05 * way, y - 0.02, z + way * 0.003], [x + 0.05 * way, y + 0.15, z + way * 0.003], [x - 0.05 * way, y + 0.15, z + way * 0.003]], '#f1ece0')
    }
  })
  const up = (rings: readonly Ring[]) => down(rings)
  body.limb(up([[0, 1.555, 0.026, 0.034, 0.038], [0, 1.585, 0.024, 0.056, 0.068], [0, 1.64, 0.018, 0.071, 0.088], [0, 1.69, 0.012, 0.076, 0.094], [0, 1.74, 0.006, 0.072, 0.088], [0, 1.775, 0, 0.05, 0.06]]), skin, sides)
  if (fine) {
    body.limb(up([[0, 1.615, 0.104, 0.011, 0.01], [0, 1.645, 0.114, 0.012, 0.013], [0, 1.685, 0.102, 0.008, 0.009]]), skin, 4)
    const lower = (pts: Point[]) => pts.map(([x, y, z]): Point => [x, y - drop, z])
    for (const side of [-1, 1]) {
      const x = side * 0.031
      body.patch(lower([[x - 0.013, 1.679, 0.1025], [x + 0.013, 1.679, 0.1025], [x + 0.013, 1.692, 0.1025], [x - 0.013, 1.692, 0.1025]]), '#2b1d18')
      body.patch(lower([[x - 0.018, 1.706, 0.102], [x + 0.018, 1.706, 0.102], [x + 0.017, 1.713, 0.1], [x - 0.017, 1.713, 0.1]]), hair)
    }
    body.patch(lower([[-0.02, 1.606, 0.1], [0.02, 1.606, 0.1], [0.016, 1.617, 0.102], [-0.016, 1.617, 0.102]]), '#8d4a40')
  }
  // hair covers the back and the crown, and leaves the face free; a headscarf goes round all of it
  if (head === 'scarf') body.limb(up([[0, 1.35, -0.03, 0.15, 0.115], [0, 1.44, -0.014, 0.135, 0.108], [0, 1.52, -0.012, 0.088, 0.086], [0, 1.58, -0.02, 0.078, 0.08], [0, 1.67, -0.024, 0.086, 0.088], [0, 1.74, -0.016, 0.085, 0.1], [0, 1.785, -0.01, 0.066, 0.082], [0, 1.812, -0.014, 0.03, 0.04]]), hair, sides)
  else body.limb(up([...(head === 'long' ? [[0, 1.27, -0.1, 0.06, 0.02], [0, 1.38, -0.09, 0.09, 0.04], [0, 1.5, -0.062, 0.092, 0.055]] as Ring[] : []), [0, head === 'long' ? 1.57 : 1.6, -0.032, 0.062, 0.055], [0, 1.66, -0.027, 0.082, 0.079], [0, 1.72, -0.013, 0.085, 0.097], [0, 1.77, -0.007, 0.071, 0.089], [0, 1.808, -0.011, 0.034, 0.045]]), hair, sides)
  if (head === 'bun') body.limb(up([[0, 1.74, -0.1, 0.02, 0.02], [0, 1.79, -0.105, 0.045, 0.042], [0, 1.835, -0.1, 0.02, 0.02]]), hair, few)
  return body.shape()
}

const SKINS = ['#d6a283', '#a87150', '#74482f', '#e2ba9d', '#8d5b3f', '#c28e72']
const HAIRS = ['#231813', '#4a3020', '#15110f', '#5f3d22', '#2b1c15']
const TOPS = ['#8c2f3f', '#2f5d73', '#c9973f', '#5f7f58', '#6b4a7c', '#b4553a', '#d8cfbd', '#37476b', '#3f6f6a']
const LEGS = ['#2b3040', '#34445f', '#4b4640', '#24262c']
const SCARVES = ['#7a3b52', '#2f4f68', '#6b5a86']
export interface Somebody { at: readonly [u: number, v: number]; y: number; /** The way they face, in radians: nought is the way v grows, and a quarter turn the way u does. */ turn: number; pose?: Pose; /** How tall in metres; pupils are from 1.5 to 1.75. */ tall?: number; tone?: number; apron?: string; adult?: boolean; slip?: boolean }

/** Sets them down. The same tone is always the same person. */
export function crowd({ to, whole, detail }: Work, people: readonly Somebody[]) {
  const random = chance(1896)
  const groups = new Map<string, { looks: Looks; stands: Stand[] }>()
  people.forEach(({ at: [u, v], y, turn, pose = 'stand', tone = Math.floor(random() * 90), tall = 1.56 + random() * 0.18, apron, adult = false, slip = false }, i) => {
    const pick = <T>(list: readonly T[], n: number) => list[Math.floor(Math.abs(n)) % list.length]
    const head = (['long', 'short', 'bun', 'short', 'long', 'scarf', 'short'] as const)[tone % 7]
    const looks: Looks = {
      skin: pick(SKINS, tone * 5 + 1), hair: head === 'scarf' ? pick(SCARVES, tone) : pick(HAIRS, tone * 3 + 2), head, top: adult ? pick(['#2c3a52', '#6a5644', '#4a3f4f'], tone) : pick(TOPS, tone * 4 + Math.floor(tone / 9)), legs: pick(LEGS, tone * 7),
      skirt: !adult && head !== 'short' && tone % 3 === 0, hood: !adult && tone % 2 === 0, apron, coat: adult, pose, slip, sides: whole ? 10 : detail.shadows ? 6 : 5,
    }
    groups.set(`${tone} ${pose} ${apron ?? ''} ${slip} ${i}`, { looks, stands: [{ at: [u, y, v], turn, size: [tall / 1.78 * 1.04, tall / 1.78, tall / 1.78 * 1.04] }] })
  })
  for (const [key, { looks, stands }] of groups) to.crowd(to.shape(`somebody ${key}`, () => somebody(looks)), stands, { name: 'own people', frame: 'building', finish: 'folk', casts: true, receives: true, spare: 'detail' })
}

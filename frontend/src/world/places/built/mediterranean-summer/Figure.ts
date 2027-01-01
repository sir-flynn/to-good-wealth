import { Color, Matrix4, Vector3 } from 'three'
import { type Shape, shapeOf, values } from '../../kit/shape'

// People in summer clothes, drawn round their own bones, for whoever sits at their table or stands across the harbour. Nobody in particular.

type Joint = readonly [x: number, y: number, z: number]
/** A place on a limb: its middle, and half its width across and fore and aft. */
type Ring = readonly [x: number, y: number, z: number, wide: number, deep: number]
type Limb = readonly [middle: Joint, end: Joint]

/** The bends of a body 1.76 m tall that faces the way z grows. The left side is given where it differs from the right one as in a mirror. */
interface Bones { hip: Joint; /** From the hips to the neck. */ neck: Joint; legs: readonly [Limb, Limb?]; arms: readonly [Limb, Limb?]; /** Degrees the head is turned to its left, and how far it is bent down. */ look?: number; nod?: number }
const leg = (x: number, z: number): Limb => [[x, 0.47, z * 0.5 + 0.03], [x, 0.06, z]]
const DOWN: Limb = [[0.25, 1.15, -0.03], [0.24, 0.9, 0.07]]
const SEAT = 0.48
export const POSES = {
  stand: { hip: [0, 0.93, 0], neck: [0, 1.46, -0.01], legs: [leg(0.1, 0.03), leg(-0.12, -0.04)], arms: [DOWN, [[-0.27, 1.17, -0.06], [-0.16, 1.0, 0.1]]] },
  walk: { hip: [0, 0.92, 0], neck: [0, 1.46, 0.03], legs: [[[0.09, 0.5, 0.17], [0.09, 0.08, 0.27]], [[-0.09, 0.47, 0.02], [-0.09, 0.1, -0.3]]], arms: [[[0.25, 1.17, -0.1], [0.24, 0.95, -0.08]], [[-0.25, 1.17, 0.08], [-0.22, 0.99, 0.25]]] },
  carry: { hip: [0, 0.93, 0], neck: [0, 1.46, 0], legs: [leg(0.1, 0.06), leg(-0.1, -0.05)], arms: [[[0.28, 1.2, 0.05], [0.2, 1.22, 0.33]], [[-0.27, 1.15, 0], [-0.2, 0.93, 0.08]]] },
  wave: { hip: [0, 0.93, 0], neck: [0, 1.46, 0], legs: [leg(0.11, 0.04), leg(-0.11, -0.04)], arms: [[[0.38, 1.56, 0.03], [0.44, 1.86, 0.06]], [[-0.27, 1.15, -0.04], [-0.17, 0.98, 0.1]]], look: -10 },
  /** At a table, leaning on it. */
  lean: { hip: [0, SEAT + 0.1, 0], neck: [0, 1.06, 0.14], legs: [[[0.13, SEAT + 0.1, 0.44], [0.13, 0.07, 0.42]], [[-0.13, SEAT + 0.1, 0.43], [-0.12, 0.07, 0.34]]], arms: [[[0.29, 0.84, 0.28], [0.12, 0.84, 0.48]], [[-0.29, 0.83, 0.26], [-0.1, 0.86, 0.46]]], look: 24 },
  /** With a glass lifted. */
  toast: { hip: [0, SEAT + 0.1, 0], neck: [0, 1.1, 0.02], legs: [[[0.12, SEAT + 0.1, 0.44], [0.12, 0.07, 0.4]], [[-0.13, SEAT + 0.1, 0.44], [-0.14, 0.07, 0.48]]], arms: [[[0.3, 0.98, 0.25], [0.14, 1.2, 0.44]], [[-0.29, 0.82, 0.18], [-0.14, 0.82, 0.43]]], look: -18, nod: -4 },
  /** Leaning back and laughing. */
  back: { hip: [0, SEAT + 0.1, 0.04], neck: [0, 1.08, -0.13], legs: [[[0.13, SEAT + 0.1, 0.48], [0.1, 0.07, 0.55]], [[-0.13, SEAT + 0.12, 0.47], [-0.04, 0.1, 0.62]]], arms: [[[0.36, 0.9, -0.12], [0.5, 0.78, 0.04]], [[-0.27, 0.83, 0.02], [-0.16, 0.66, 0.26]]], look: 30, nod: -8 },
  /** On a mattress, propped on the arms. */
  sun: { hip: [0, 0.12, 0], neck: [0, 0.56, -0.28], legs: [[[0.1, 0.42, 0.38], [0.1, 0.06, 0.66]], [[-0.11, 0.14, 0.46], [-0.13, 0.07, 0.92]]], arms: [[[0.25, 0.3, -0.42], [0.27, 0.04, -0.34]], [[-0.25, 0.3, -0.42], [-0.28, 0.04, -0.34]]], look: -25, nod: -6 },
  /** Going up a ladder, out of the water. */
  climb: { hip: [0, 0.94, -0.16], neck: [0, 1.46, -0.02], legs: [[[0.11, 0.78, 0.2], [0.11, 0.42, 0.13]], [[-0.1, 0.5, -0.02], [-0.1, 0.06, 0.1]]], arms: [[[0.24, 1.3, 0.2], [0.21, 1.52, 0.32]], [[-0.24, 1.24, 0.22], [-0.21, 1.3, 0.36]]], look: 14 },
  /** A long step from one deck to another, with a hand held out. */
  board: { hip: [0, 0.9, 0], neck: [0, 1.42, 0.12], legs: [[[0.1, 0.62, 0.3], [0.1, 0.22, 0.36]], [[-0.1, 0.46, -0.08], [-0.1, 0.07, -0.3]]], arms: [[[0.27, 1.26, 0.28], [0.24, 1.26, 0.55]], [[-0.3, 1.2, -0.04], [-0.38, 1.02, 0.12]]] },
  /** At an oar, or at a wheel. */
  hold: { hip: [0, SEAT + 0.1, 0], neck: [0, 1.08, 0.1], legs: [[[0.13, SEAT + 0.06, 0.42], [0.13, 0.07, 0.5]]], arms: [[[0.27, 0.86, 0.22], [0.2, 0.8, 0.46]]] },
} as const satisfies Record<string, Bones>
export type Pose = keyof typeof POSES

export interface Looks {
  skin: string
  hair: string
  top: string
  /** Trousers, shorts or a skirt. */
  legs: string
  /** A dress down to the knees in the colour of the top. */
  dress?: boolean
  /** Long trousers. */
  long?: boolean
  /** Bathing things: bare arms, legs and middle. */
  swim?: boolean
  /** Long hair, or a straw hat. */
  tress?: boolean
  hat?: string
  glass?: boolean
  apron?: boolean
  /** Sides of a limb: 4 for a dot across the water, 9 for the table. */
  sides?: number
}

const mix = (p: Joint, q: Joint, t: number): Joint => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
const mirrored = ([[a, b, c], [d, e, f]]: Limb): Limb => [[-a, b, c], [-d, e, f]]

class Body {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly colour: number[] = []
  private readonly index: number[] = []
  place = new Matrix4()

  /** Skin drawn over rings, closed at both ends. */
  limb(rings: readonly Ring[], colour: string, sides: number) {
    const tone = new Color(colour)
    const [across, fore, way, out, at, before] = Array.from({ length: 6 }, () => new Vector3())
    const middle = (i: number, to: Vector3) => to.set(rings[i][0], rings[i][1], rings[i][2])
    const first = this.position.length / 3
    rings.forEach(([, , , wide, deep], i) => {
      const [last, next] = [rings[Math.max(0, i - 1)], rings[Math.min(i + 1, rings.length - 1)]]
      middle(Math.min(i + 1, rings.length - 1), way).sub(middle(Math.max(0, i - 1), before)).normalize()
      fore.crossVectors(way, across.set(1, 0, 0)).normalize()
      across.crossVectors(fore, way)
      const slope = (last[3] + last[4] - next[3] - next[4]) / 2 / (Math.hypot(next[0] - last[0], next[1] - last[1], next[2] - last[2]) || 1)
      for (let n = 0; n < sides; n++) {
        const a = (n + 0.5) / sides * Math.PI * 2
        middle(i, at).addScaledVector(across, Math.sin(a) * wide).addScaledVector(fore, Math.cos(a) * deep).applyMatrix4(this.place)
        out.set(0, 0, 0).addScaledVector(across, Math.sin(a) / Math.max(wide, 0.01)).addScaledVector(fore, Math.cos(a) / Math.max(deep, 0.01)).normalize().addScaledVector(way, slope).transformDirection(this.place)
        this.position.push(at.x, at.y, at.z)
        this.normal.push(out.x, out.y, out.z)
        this.colour.push(tone.r, tone.g, tone.b)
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

  shape = (): Shape => shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.colour, 3) }, this.index)
}

const round = (p: Joint, r: number): Ring => [...p, r, r]

/** Somebody in one pose, 1.76 m tall when they stand, with their feet, or what they sit on, at nought. */
export function figure(pose: Pose, { skin, hair, top, legs, dress = false, long = false, swim = false, tress = false, hat, glass = false, apron = false, sides = 8 }: Looks): Shape {
  const body = new Body()
  const few = Math.max(4, sides - 2)
  const fine = sides > 5
  const { hip, neck, legs: [right, left = mirrored(right)], arms: [arm, other = mirrored(arm)], look = 0, nod = 0 } = POSES[pose] as Bones
  const spine = (t: number, wide: number, deep: number, out = 0): Ring => { const [x, y, z] = mix(hip, neck, t); return [x, y, z + out, wide, deep] }
  ;[right, left].forEach(([knee, foot], i) => {
    const side = i ? -1 : 1
    const thigh: Joint = [hip[0] + side * 0.09, hip[1] - 0.02, hip[2]]
    const cloth = swim ? skin : legs
    body.limb([round(thigh, 0.096), round(mix(thigh, knee, 0.55), 0.078), round(knee, 0.062)], dress && !swim ? top : cloth, few)
    body.limb([round(knee, 0.06), round(mix(knee, foot, 0.35), 0.058), round(mix(knee, foot, 0.92), 0.036)], long && !dress && !swim ? legs : skin, few)
    if (!fine) return
    const toe = pose === 'sun' ? 0.02 : 0.13
    body.limb([[foot[0], foot[1] - 0.02, foot[2] - 0.05, 0.03, 0.03], [foot[0], foot[1] - 0.02, foot[2] + 0.02, 0.04, 0.04], [foot[0], foot[1] - 0.035, foot[2] + toe, 0.036, 0.018]], swim || dress ? skin : '#d8cfbd', 5)
  })
  if (dress) { // the skirt goes over the knees
    const knees = mix(right[0], left[0], 0.5)
    const sits = knees[1] > hip[1] - 0.25
    const hem: Joint = sits ? [knees[0], knees[1] + 0.0, knees[2] + 0.02] : [knees[0], knees[1] + 0.02, knees[2]]
    body.limb([[...mix(hip, hem, 0), 0.165, 0.13], [...mix(hip, hem, 0.5), 0.185, sits ? 0.11 : 0.16], [...hem, sits ? 0.19 : 0.215, sits ? 0.1 : 0.19]], top, sides)
  }
  const shirt = swim ? skin : top
  body.limb([spine(-0.12, 0.155, 0.115), spine(0.05, 0.172, 0.122), spine(0.32, dress || swim ? 0.13 : 0.155, 0.105), spine(0.68, 0.178, 0.122, 0.008), spine(0.86, 0.182, 0.1), spine(0.96, 0.12, 0.075), spine(1.02, 0.055, 0.055)], shirt, sides)
  if (swim) {
    body.limb([spine(-0.14, 0.16, 0.12), spine(0.02, 0.18, 0.13), spine(0.13, 0.168, 0.122)], legs, sides)
    if (tress) body.limb([spine(0.58, 0.172, 0.118, 0.012), spine(0.68, 0.184, 0.132, 0.012), spine(0.78, 0.18, 0.115, 0.008)], legs, sides)
  }
  if (apron) body.limb([[hip[0], hip[1] - 0.36, hip[2] + 0.05, 0.17, 0.09], [hip[0], hip[1] + 0.06, hip[2] + 0.02, 0.18, 0.125]], '#23262b', sides)
  ;[arm, other].forEach(([elbow, hand], i) => {
    const side = i ? -1 : 1
    const [x, y, z] = mix(hip, neck, 0.9)
    const shoulder: Joint = [x + side * 0.175, y, z]
    const sleeve = mix(shoulder, elbow, 0.62)
    body.limb([round([x + side * 0.13, y + 0.02, z], 0.05), round(shoulder, 0.06), round(sleeve, dress || swim ? 0.045 : 0.058)], shirt, few)
    body.limb([round(mix(shoulder, elbow, 0.56), 0.045), round(elbow, 0.042), round(mix(elbow, hand, 0.4), 0.04), round(mix(elbow, hand, 0.92), 0.028)], skin, few)
    if (fine) body.limb([round(mix(elbow, hand, 0.9), 0.026), round(hand, 0.038), round(mix(elbow, hand, 1.2), 0.022)], skin, 5)
    if (glass && !i && fine) {
      const [a, b, c] = mix(elbow, hand, 1.12)
      body.limb([[a, b - 0.04, c, 0.03, 0.03], [a, b - 0.035, c, 0.008, 0.008], [a, b + 0.03, c, 0.008, 0.008], [a, b + 0.06, c, 0.032, 0.032], [a, b + 0.13, c, 0.038, 0.038]], '#e9c46a', 6)
    }
    if (apron && !i) {
      const [a, b, c] = mix(elbow, hand, 1.2)
      body.limb([[a, b + 0.02, c, 0.03, 0.03], [a, b + 0.03, c, 0.19, 0.19], [a, b + 0.05, c, 0.2, 0.2]], '#c9ccce', sides + 2)
    }
  })
  // the head, about its own middle
  body.limb([[neck[0], neck[1] - 0.02, neck[2], 0.05, 0.05], [neck[0], neck[1] + 0.12, neck[2] + 0.02, 0.046, 0.048]], skin, few)
  body.place = new Matrix4().makeTranslation(neck[0], neck[1] + 0.08, neck[2] + 0.012).multiply(new Matrix4().makeRotationY(look * Math.PI / 180)).multiply(new Matrix4().makeRotationX(nod * Math.PI / 180))
  body.limb([[0, 0.012, 0.034, 0.03, 0.034], [0, 0.03, 0.028, 0.054, 0.062], [0, 0.066, 0.02, 0.07, 0.08], [0, 0.11, 0.014, 0.077, 0.088], [0, 0.155, 0.008, 0.078, 0.092], [0, 0.195, 0.002, 0.068, 0.084], [0, 0.222, 0, 0.04, 0.05]], skin, sides)
  if (fine) {
    body.limb([[0, 0.072, 0.096, 0.012, 0.01], [0, 0.088, 0.11, 0.013, 0.012], [0, 0.128, 0.098, 0.007, 0.008]], skin, 4)
    if (!hat || tress) body.limb([[-0.062, 0.126, 0.066, 0.008, 0.008], [-0.034, 0.124, 0.09, 0.02, 0.011], [0, 0.128, 0.104, 0.007, 0.006], [0.034, 0.124, 0.09, 0.02, 0.011], [0.062, 0.126, 0.066, 0.008, 0.008]], '#1b1a1c', 4) // dark glasses against the sun
    body.limb([[-0.02, 0.045, 0.084, 0.006, 0.006], [0, 0.041, 0.092, 0.009, 0.008], [0.02, 0.045, 0.084, 0.006, 0.006]], '#a5584f', 4)
  }
  body.limb([...(tress ? [[0, -0.14, -0.07, 0.05, 0.02], [0, -0.03, -0.065, 0.088, 0.042], [0, 0.06, -0.05, 0.088, 0.058]] as Ring[] : [[0, 0.035, -0.045, 0.056, 0.045]] as Ring[]), [0, 0.1, -0.034, 0.088, 0.076], [0, 0.155, -0.02, 0.09, 0.092], [0, 0.2, -0.008, 0.08, 0.094], [0, 0.235, -0.006, 0.052, 0.066], [0, 0.25, -0.008, 0.02, 0.028]], hair, sides)
  if (hat) {
    body.limb([[0, 0.158, 0.002, 0.19, 0.205], [0, 0.172, 0, 0.18, 0.195], [0, 0.182, -0.004, 0.1, 0.112], [0, 0.262, -0.006, 0.085, 0.098], [0, 0.28, -0.006, 0.05, 0.06]], hat, sides + 2)
    if (fine) body.limb([[0, 0.178, -0.004, 0.104, 0.116], [0, 0.206, -0.004, 0.098, 0.11]], '#2c3144', sides + 2)
  }
  return body.shape()
}

export const SKINS = ['#d9a888', '#b57f5d', '#84543a', '#e5bfa4', '#c6937a']
export const HAIRS = ['#1d1512', '#3b271a', '#6b4426', '#b28d58', '#9a968f']

import { BoxGeometry, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry, Vector3 } from 'three'
import { merged } from '../../kit/merge'
import type { Stand } from '../../kit/parts'
import { fromGeometry } from '../../kit/shape'
import type { Work } from '../kind'

// People with something to do, which the kit's own are not made for: at a microscope, on a bench, on a bicycle, waving. Nobody in particular.

type Joint = readonly [x: number, y: number, z: number]
/** Shoulder, elbow, hand; hip, knee, foot. */
type Limb = readonly [Joint, Joint, Joint]
/** How somebody holds themselves, facing z. `lean` is how far the head and chest come forward of the hips, and `seat` how high they sit. */
interface Pose { arms: readonly [Limb, Limb]; legs: readonly [Limb, Limb]; lean?: number; hips?: number }

const standing = (x: number): Limb => [[x, 0.88, 0], [x, 0.47, 0.03], [x * 1.15, 0.05, 0]]
const sitting = (x: number, hips: number): Limb => [[x, hips, 0], [x * 1.3, hips - 0.02, 0.42], [x * 1.3, hips - 0.44, 0.44]]
const hanging = (x: number): Limb => [[x, 1.42, 0], [x * 1.25, 1.14, 0], [x * 1.1, 0.88, 0.07]]
const reaching = (x: number, lean = 0.06): Limb => [[x, 1.4, lean], [x * 1.15, 1.14, 0.17], [x * 0.55, 1.12, 0.42]]

export const POSES = {
  stand: { arms: [hanging(-0.21), hanging(0.21)], legs: [standing(-0.09), standing(0.09)] },
  /** One hand on what lies before them. */
  work: { arms: [reaching(-0.21), reaching(0.21)], legs: [standing(-0.09), standing(0.09)], lean: 0.1 },
  /** Bent over the eyepiece. */
  look: { arms: [reaching(-0.21, 0.16), reaching(0.21, 0.16)], legs: [standing(-0.09), standing(0.09)], lean: 0.24 },
  wave: { arms: [[[-0.21, 1.42, 0], [-0.42, 1.52, 0.1], [-0.36, 1.82, 0.16]], [[0.21, 1.42, 0], [0.28, 1.15, 0.04], [0.3, 1.0, 0.24]]], legs: [standing(-0.09), standing(0.09)] },
  walk: { arms: [[[-0.21, 1.42, 0], [-0.25, 1.15, -0.1], [-0.23, 0.93, -0.03]], [[0.21, 1.42, 0], [0.25, 1.15, 0.08], [0.21, 0.94, 0.22]]], legs: [[[-0.09, 0.88, 0], [-0.09, 0.48, 0.17], [-0.09, 0.05, 0.26]], [[0.09, 0.88, 0], [0.09, 0.47, -0.05], [0.09, 0.12, -0.36]]], lean: 0.04 },
  sit: { arms: [[[-0.2, 1.05, 0.02], [-0.25, 0.78, 0.08], [-0.1, 0.62, 0.3]], [[0.2, 1.05, 0.02], [0.25, 0.78, 0.08], [0.1, 0.62, 0.3]]], legs: [sitting(-0.1, 0.5), sitting(0.1, 0.5)], hips: 0.5 },
  /** At a table: one hand points at the sheet. */
  argue: { arms: [[[-0.2, 1.05, 0.04], [-0.28, 0.86, 0.24], [-0.14, 0.8, 0.5]], [[0.2, 1.05, 0.04], [0.34, 1.0, 0.24], [0.26, 1.22, 0.42]]], legs: [sitting(-0.1, 0.5), sitting(0.1, 0.5)], hips: 0.5, lean: 0.08 },
  ride: { arms: [[[-0.19, 1.43, 0.16], [-0.26, 1.2, 0.34], [-0.22, 1.1, 0.56]], [[0.19, 1.43, 0.16], [0.26, 1.2, 0.34], [0.22, 1.1, 0.56]]], legs: [[[-0.09, 0.98, -0.12], [-0.1, 0.76, 0.26], [-0.1, 0.34, 0.12]], [[0.09, 0.98, -0.12], [0.1, 0.6, 0.22], [0.1, 0.16, 0.0]]], hips: 0.98, lean: 0.26 },
} satisfies Record<string, Pose>
export type PoseName = keyof typeof POSES

/** What they wear, and the colour of skin and hair. A long coat is a laboratory's. */
export interface Dress { coat: string; legs?: string; skin?: string; hair?: string; long?: boolean; /** Hair to the shoulder. */ mane?: boolean }

const UP = new Vector3(0, 1, 0)

function bone(a: Joint, b: Joint, from: number, to: number, sides: number) {
  const way = new Vector3(...b).sub(new Vector3(...a))
  const long = way.length()
  return new CylinderGeometry(to, from, long, sides).translate(0, long / 2, 0).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate(...a)
}

/** Somebody 1.76 m tall, as one shape with their colours in it. */
function somebody(name: PoseName, { coat, legs = '#2b3040', skin = '#c99878', hair = '#3a2a20', long = false, mane = false }: Dress, fine: boolean) {
  const { arms, legs: limbs, lean = 0, hips = 0.88 }: Pose = POSES[name]
  const sides = fine ? 6 : 4
  const parts: BufferGeometry[] = []
  const add = (shape: BufferGeometry, colour: string) => {
    const { r, g, b } = new Color(colour)
    const count = shape.attributes.position.count
    shape.deleteAttribute('uv')
    parts.push(shape.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3)))
  }
  const seat = limbs[0][0][2]
  const chest = hips + 0.32
  const tilt = Math.atan2(lean, 0.5)
  const forward = (shape: BufferGeometry) => shape.translate(0, -hips, 0).rotateX(tilt).translate(0, hips, seat)
  add(forward(new CapsuleGeometry(0.155, 0.32, fine ? 3 : 1, sides + 2).scale(1.2, 1, 0.76).translate(0, chest, 0)), coat)
  if (long) add(new CylinderGeometry(0.17, 0.235, hips > 0.8 ? 0.46 : 0.2, sides + 2).scale(1.05, 1, 0.8).translate(0, hips > 0.8 ? 0.77 : hips + 0.04, seat), coat)
  else add(new CylinderGeometry(0.17, 0.185, 0.2, sides + 2).scale(1, 1, 0.76).translate(0, hips + 0.02, seat), coat)
  for (const [shoulder, elbow, hand] of arms) {
    add(bone(shoulder, elbow, 0.06, 0.05, sides), coat)
    add(bone(elbow, hand, 0.05, 0.036, sides), coat)
    add(new SphereGeometry(0.046, fine ? 6 : 4, fine ? 5 : 3).translate(...hand), skin)
  }
  for (const [hip, knee, foot] of limbs) {
    add(bone(hip, knee, 0.088, 0.064, sides), legs)
    add(bone(knee, foot, 0.064, 0.045, sides), legs)
    add(new BoxGeometry(0.09, 0.07, 0.26).translate(foot[0], foot[1] - 0.01, foot[2] + 0.06), '#1d1b1c')
  }
  const head = hips + 0.755
  add(forward(new CylinderGeometry(0.05, 0.055, 0.14, 6).translate(0, head - 0.13, 0)), skin)
  add(forward(new SphereGeometry(0.108, fine ? 10 : 6, fine ? 8 : 5).scale(0.88, 1.15, 0.98).translate(0, head, 0.012)), skin)
  add(forward(new SphereGeometry(0.118, fine ? 10 : 6, fine ? 7 : 4, 0, 6.2832, 0, 1.75).rotateX(-0.42).scale(0.94, 1.1, 1.02).translate(0, head + 0.02, -0.008)), hair)
  if (mane) add(forward(new SphereGeometry(0.11, 8, 6).scale(1.02, 1.35, 0.7).translate(0, head - 0.1, -0.07)), hair)
  return fromGeometry(merged(parts)!)
}

export interface Somebody extends Dress { u: number; v: number; y?: number; /** Which way they face: 0 is out of the front, towards v. */ turn?: number; pose?: PoseName; tall?: number }

const [SKINS, HAIRS, COATS, LEGS] = [['#d8a888', '#b98563', '#7d5138', '#e3bda0', '#a06e4e'], ['#3a2a20', '#1d1714', '#8a6238', '#5b3a26', '#b9b2a8'], ['#2c3a55', '#7a3440', '#8c7f68', '#3e5a49', '#b5714a', '#5d83a6', '#6a4468', '#c9b48c'], ['#23252b', '#4a4238', '#2d3a55', '#6b655a']]
/** Somebody of chance looks, by a number: of whoever stands at a place the same one is always there. */
export const anybody = (i: number, white = false): Dress => ({ coat: white ? '#dedfdd' : COATS[i * 5 % 8], long: white, legs: LEGS[i * 3 % 4], skin: SKINS[i * 7 % 5], hair: HAIRS[i * 3 % 5], mane: i % 3 === 1 })

/** Sets people down. Those of one pose and dress share one shape. `finish` is what lights them: skin out of doors, lab or hall within. */
export function setPeople({ to, at, detail }: Work, people: readonly Somebody[], name: string, finish: 'skin' | 'lab' | 'hall' = 'skin') {
  const crowds = new Map<string, { shape: string; stands: Stand[] }>()
  for (const { u, v, y = at(u, v), turn = 0, pose = 'stand', tall = 0.94 + Math.abs(Math.sin(u * 7 + v * 3)) * 0.1, ...dress } of people) {
    const key = `${pose} ${JSON.stringify(dress)}`
    let crowd = crowds.get(key)
    if (!crowd) crowds.set(key, crowd = { shape: to.shape(`somebody ${key}`, () => somebody(pose, dress, detail.mouldings)), stands: [] })
    crowd.stands.push({ at: [u, y, v], turn, size: tall })
  }
  for (const { shape, stands } of crowds.values()) to.crowd(shape, stands, { name, frame: 'building', finish, casts: finish === 'skin' && detail.mouldings, receives: finish === 'skin' })
}

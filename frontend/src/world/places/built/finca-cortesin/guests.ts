import { type BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry, Vector3 } from 'three'
import { merged } from '../../kit/merge'
import { chance } from '../../kit/random'
import { fromGeometry } from '../../kit/shape'
import type { Work } from '../kind'

// The few who are up this early, each dressed for what they do: guests in white linen, and staff in white coats over dark trousers. They face
// the south at a turn of nought, as the people of the kit do. Nobody in particular.

type Joint = readonly [x: number, y: number, z: number]
export type Pose = 'stand' | 'stroll' | 'serve' | 'sit' | 'lie' | 'swim'
export interface Guest { at: Joint; turn: number; pose: Pose; top: string; legs: string; hat?: string; dress?: boolean }

/** How high the hips are, how far the back leans, and where the left side has its knee, foot, elbow and hand. `other` is the right side where it differs. Arms are measured from the shoulders' middle. */
interface Stance { hip: number; lean: number; knee: Joint; foot: Joint; elbow: Joint; hand: Joint; other?: Partial<Record<'knee' | 'foot' | 'elbow' | 'hand', Joint>> }
const STANCES: Record<Pose, Stance> = {
  stand: { hip: 0.9, lean: 0, knee: [0.1, 0.48, 0.03], foot: [0.12, 0.05, 0], elbow: [0.27, -0.27, -0.02], hand: [0.2, -0.5, 0.08], other: { elbow: [0.29, -0.24, -0.08], hand: [0.13, -0.38, 0.12] } },
  stroll: { hip: 0.89, lean: 0.04, knee: [0.09, 0.49, 0.18], foot: [0.09, 0.06, 0.28], elbow: [0.25, -0.27, -0.1], hand: [0.22, -0.5, -0.06], other: { knee: [0.09, 0.47, -0.05], foot: [0.09, 0.12, -0.34], elbow: [0.25, -0.26, 0.08], hand: [0.2, -0.44, 0.22] } },
  serve: { hip: 0.9, lean: 0, knee: [0.09, 0.49, 0.12], foot: [0.09, 0.05, 0.17], elbow: [0.25, -0.25, 0.04], hand: [0.2, -0.2, 0.3], other: { knee: [0.09, 0.48, -0.02], foot: [0.09, 0.08, -0.2], hand: [0.2, -0.2, 0.3] } },
  sit: { hip: 0.52, lean: -0.06, knee: [0.12, 0.53, 0.42], foot: [0.13, 0.05, 0.4], elbow: [0.26, -0.26, 0.1], hand: [0.15, -0.28, 0.36], other: { elbow: [0.28, -0.22, 0.12], hand: [0.07, -0.08, 0.3] } },
  lie: { hip: 0.54, lean: -0.95, knee: [0.1, 0.62, 0.42], foot: [0.1, 0.5, 0.86], elbow: [0.25, -0.2, 0.16], hand: [0.1, -0.14, 0.34] },
  swim: { hip: -0.5, lean: 0.35, knee: [0.1, -0.7, -0.4], foot: [0.1, -0.6, -0.8], elbow: [0.38, -0.04, 0.2], hand: [0.52, -0.06, 0.42], other: { elbow: [0.34, -0.03, 0.24], hand: [0.36, -0.05, 0.5] } },
}

const UP = new Vector3(0, 1, 0)
function bone(a: Vector3, b: Vector3, from: number, to: number, sides = 5) {
  const way = b.clone().sub(a)
  const long = way.length()
  return new CylinderGeometry(to, from, long, sides).translate(0, long / 2, 0).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate(a.x, a.y, a.z)
}
function tinted(shape: BufferGeometry, colour: string | Color) {
  const { r, g, b } = new Color(colour)
  return shape.setAttribute('color', new Float32BufferAttribute(Array.from({ length: shape.attributes.position.count }, () => [r, g, b]).flat(), 3))
}

function person({ at: [u, y, v], turn, pose, top, legs, hat, dress }: Guest, run: number): BufferGeometry {
  const { hip, lean, other = {}, ...left } = STANCES[pose]
  const random = chance(run + 5)
  const skin = ['#d9a987', '#b98563', '#8f5f43', '#e2b899'][Math.floor(random() * 4)]
  const hair = ['#3a2a20', '#1d1917', '#8a6a42', '#b9b2a8'][Math.floor(random() * 4)]
  const bare = pose === 'swim'
  const parts: BufferGeometry[] = []
  const upper: BufferGeometry[] = []
  for (const way of [1, -1]) {
    const { knee, foot, elbow, hand } = way > 0 ? left : { ...left, ...other }
    const at = ([x, y, z]: Joint, up = 0) => new Vector3(x * way, y + up, z)
    const [k, f] = [at(knee), at(foot)]
    parts.push(tinted(bone(new Vector3(0.085 * way, hip, 0), k, 0.088, 0.062), legs), tinted(bone(k, f, 0.062, 0.046), dress ? skin : legs))
    parts.push(tinted(new SphereGeometry(0.07, 5, 4).scale(0.72, 0.58, 1.75).translate(f.x, Math.max(0.04, f.y), f.z + 0.06), pose === 'serve' ? '#1d1c1e' : skin))
    const [s, e, h] = [new Vector3(0.19 * way, hip + 0.54, 0), at(elbow, hip + 0.54), at(hand, hip + 0.54)]
    upper.push(tinted(bone(s, e, 0.056, 0.046), bare ? skin : top), tinted(bone(e, h, 0.044, 0.032), pose === 'serve' ? top : skin), tinted(new SphereGeometry(0.042, 5, 3).translate(h.x, h.y, h.z), skin), tinted(new SphereGeometry(0.066, 6, 4).translate(s.x, s.y, s.z), bare ? skin : top))
  }
  upper.push(tinted(new CapsuleGeometry(0.15, 0.3, 2, 7).scale(1.18, 1, 0.74).translate(0, hip + 0.34, 0), top), tinted(new CylinderGeometry(0.15, 0.17, 0.2, 10).scale(1, 1, 0.78).translate(0, hip + 0.06, 0), dress ? top : legs))
  if (dress) parts.push(tinted(new CylinderGeometry(0.16, 0.3, 0.55, 10, 1, true).translate(0, hip - 0.26, 0.02), top))
  const face = hip + 0.765
  upper.push(tinted(new CylinderGeometry(0.048, 0.055, 0.14, 7).translate(0, face - 0.13, 0), skin), tinted(new SphereGeometry(0.105, 8, 6).scale(0.86, 1.15, 0.97).translate(0, face, 0.012), skin), tinted(new SphereGeometry(0.114, 8, 4, 0, 6.2832, 0, 1.8).rotateX(-0.45).scale(0.92, 1.1, 1).translate(0, face + 0.018, -0.01), hair))
  if (dress) upper.push(tinted(new SphereGeometry(0.06, 7, 6).translate(0, face + 0.06, -0.12), hair))
  if (hat) upper.push(tinted(new ConeGeometry(0.25, 0.05, 14).translate(0, face + 0.085, 0), hat), tinted(new CylinderGeometry(0.1, 0.115, 0.12, 12).translate(0, face + 0.14, 0), hat))
  if (pose === 'serve') { // a tray with a pot and two cups
    const tray = hip + 0.38
    upper.push(tinted(new CylinderGeometry(0.24, 0.22, 0.02, 14).translate(0, tray, 0.36), '#c9c6bf'), tinted(new CylinderGeometry(0.045, 0.06, 0.17, 8).translate(0.06, tray + 0.09, 0.36), '#d8d5ce'), ...[[-0.08, 0.3], [-0.06, 0.45]].map(([x, z]) => tinted(new CylinderGeometry(0.035, 0.025, 0.05, 7).translate(x, tray + 0.035, z), '#f4f1ea')))
  }
  if (pose === 'lie') upper.push(tinted(new CylinderGeometry(0.13, 0.13, 0.02, 4).rotateX(1.2).translate(0, hip + 0.46, 0.38), '#b8473a')) // a book
  for (const each of upper) parts.push(each.translate(0, -hip, 0).rotateX(lean).translate(0, hip, 0))
  return merged(parts.map((each) => (each.index ? each.toNonIndexed() : each)))!.rotateY(turn).translate(u, y, v)
}

/** Sets them down, all in one shape, so that they are drawn in one go. */
export function guests({ to }: Work, those: readonly Guest[]) {
  to.add(fromGeometry(merged(those.map(person))!, ['position', 'normal', 'color']), { name: 'own guests', frame: 'building', finish: 'skin', casts: true, receives: true, spare: 'detail' })
}

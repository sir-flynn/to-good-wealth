import { Matrix4, Quaternion, Vector3 } from 'three'
import type { At, Solid } from '../../kit/building/Solid'

// Somebody made of joints: hips, a back that leans, and arms and legs that find their own elbows and knees. Ahead is x, up is y, and
// their right hand is at z above nought. Metres for somebody of 1.78.

export interface Pose {
  hip: At
  /** Degrees the back leans ahead, and to their right. */
  lean?: number
  aside?: number
  /** Left and right: where the ankle is, and which way the knee points. */
  feet: readonly [At, At]
  knees?: readonly [At, At]
  hands: readonly [At, At]
  elbows?: readonly [At, At]
  /** Degrees the head looks down, and turns to their right. */
  nod?: number
  look?: number
}
export interface Person { at: At; /** Degrees to starboard of the way the boat sails. */ facing: number; /** Degrees they stand out of line with the mast, to be upright on a deck that is not. */ upright?: number; pose: Pose; top: string; legs: string; skin: string; cap?: string; hair?: string; tall?: number; bare?: boolean; /** Dark glasses against the glare. */ shades?: boolean }

const RAD = Math.PI / 180
const list = (v: Vector3) => v.toArray() as unknown as At

/** Where an elbow or a knee has to be, and how far the hand gets. */
function joint(from: Vector3, to: Vector3, [upper, lower]: readonly [number, number], hint: At) {
  const way = to.clone().sub(from)
  const far = Math.min(way.length(), upper + lower - 0.004)
  way.normalize()
  const out = new Vector3(...hint)
  out.addScaledVector(way, -out.dot(way)).normalize()
  const near = (upper ** 2 - lower ** 2 + far ** 2) / (2 * far)
  return { middle: from.clone().addScaledVector(way, near).addScaledVector(out, Math.sqrt(Math.max(0, upper ** 2 - near ** 2))), end: from.clone().addScaledVector(way, far) }
}

export function person(s: Solid, boat: Matrix4, { at, facing, upright = 0, pose, top, legs, skin, cap, hair = '#3a2a20', tall = 1, bare = true, shades = false }: Person, n: number) {
  const turned = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), upright * RAD).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -facing * RAD))
  s.place = boat.clone().multiply(new Matrix4().compose(new Vector3(...at), turned, new Vector3(tall, tall, tall)))
  const { hip, lean = 0, aside = 0, feet, knees = [[1, 0.2, -0.15], [1, 0.2, 0.15]], hands, elbows = [[-0.4, -0.7, -0.5], [-0.4, -0.7, 0.5]], nod = 0, look = 0 } = pose
  const back = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -lean * RAD).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), aside * RAD))
  const body = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(back).add(new Vector3(...hip))
  const limb = (a: Vector3, b: Vector3, r: readonly [number, number], colour: string) => s.pipe('crew', [list(a), list(b)], r, colour, n)
  const ball = (v: Vector3, r: At, colour: string) => s.ball('crew', list(v), r, colour, n)
  ;[-1, 1].forEach((way, i) => {
    const from = body(0, 0, way * 0.095)
    const { middle, end } = joint(from, new Vector3(...feet[i]), [0.44, 0.43], knees[i])
    // shorts end above the knee
    const hem = from.clone().lerp(middle, 0.82)
    limb(from, hem, [0.1, 0.088], legs)
    limb(from.clone().lerp(middle, 0.78), middle, [0.07, 0.058], skin)
    ball(middle, [0.06, 0.06, 0.06], skin)
    limb(middle, end, [0.058, 0.04], skin)
    const toe = middle.clone().sub(end).normalize()
    const shoe = new Vector3(0.1, 0, 0).addScaledVector(toe, -0.1 * toe.x).add(end)
    ball(shoe.addScaledVector(toe, -0.035), [0.13, 0.05, 0.05], '#efeae0')
  })
  const girth: readonly (readonly [y: number, wide: number, deep: number])[] = [[0.0, 0.15, 0.112], [0.06, 0.166, 0.122], [0.2, 0.155, 0.108], [0.36, 0.187, 0.122], [0.47, 0.2, 0.112], [0.545, 0.145, 0.085], [0.585, 0.062, 0.058]]
  s.skin('crew', n + 2, girth.length * 2 - 2, (a, t) => {
    const k = Math.min(girth.length - 1.001, t * (girth.length - 1))
    const i = Math.floor(k)
    const [y, wide, deep] = [0, 1, 2].map((each) => girth[i][each] + (girth[i + 1][each] - girth[i][each]) * (k - i))
    return list(body(Math.cos(a * Math.PI * 2) * deep, y, -Math.sin(a * Math.PI * 2) * wide))
  }, top)
  ball(body(0, -0.03, 0), [0.145, 0.115, 0.178], legs)
  ;[-1, 1].forEach((way, i) => {
    const from = body(0, 0.48, way * 0.185)
    const { middle, end } = joint(from, new Vector3(...hands[i]), [0.29, 0.27], elbows[i])
    ball(from, [0.068, 0.068, 0.068], top)
    const sleeve = from.clone().lerp(middle, bare ? 0.55 : 1)
    limb(from, sleeve, [0.066, 0.06], top)
    limb(from.clone().lerp(middle, 0.5), middle, [0.045, 0.04], bare ? skin : top)
    ball(middle, [0.042, 0.042, 0.042], bare ? skin : top)
    limb(middle, end, [0.04, 0.03], skin)
    ball(end, [0.046, 0.046, 0.04], skin)
  })
  const turn = back.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -look * RAD)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -(nod - lean * 0.6) * RAD))
  const neck = body(0.01, 0.6, 0)
  const head = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(turn).add(neck)
  limb(body(0, 0.55, 0), head(0.01, 0.08, 0), [0.054, 0.052], skin)
  ball(head(0.022, 0.165, 0), [0.1, 0.125, 0.082], skin)
  ball(head(-0.016, 0.19, 0), [0.104, 0.112, 0.091], hair)
  if (n > 7) ball(head(0.122, 0.15, 0), [0.022, 0.026, 0.017], skin)
  if (shades && n > 7) s.pipe('crew', [[0.04, 0.182, -0.083], [0.1, 0.182, -0.055], [0.108, 0.176, -0.032], [0.12, 0.184, 0], [0.108, 0.176, 0.032], [0.1, 0.182, 0.055], [0.04, 0.182, 0.083]].map(([x, y, z]) => list(head(x, y, z))), 0.013, '#17191c', 6)
  if (cap) {
    ball(head(0.006, 0.222, 0), [0.11, 0.082, 0.096], cap)
    ball(head(0.125, 0.205, 0), [0.085, 0.014, 0.07], cap)
  }
  s.place = new Matrix4()
}

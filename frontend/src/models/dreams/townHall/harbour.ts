import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'

const hullPaint = finish('#6a6496', 0.6)
const creel = finish('#a07a62', 0.9)
const WATER = 0.075

/** A coble, the flat-bottomed boat of this coast: high sharp bow, low square stern. */
function coble(s: Sculptor, at: Matrix4, high: boolean): void {
  const stations = high ? 12 : 7
  const section = (t: number) => {
    const beam = 0.085 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.35)) * Math.sqrt(1 - t ** 5) + 0.0008
    const sheer = 0.055 + 0.075 * t ** 2.4
    const z = -0.24 + t * 0.5
    const keel = 0.022 * t ** 4
    return [[-beam, sheer], [-beam * 0.72, sheer * 0.4], [-beam * 0.3, keel], [beam * 0.3, keel], [beam * 0.72, sheer * 0.4], [beam, sheer]]
      .map(([x, y]) => new Vector3(x, y, z).applyMatrix4(at))
  }
  for (let i = 0; i < stations; i++) {
    const near = section(i / stations)
    const far = section((i + 1) / stations)
    for (let k = 0; k < 5; k++) {
      const normal = near[k + 1].clone().sub(near[k]).cross(far[k].clone().sub(near[k])).normalize().negate()
      const paint = k === 0 || k === 4 ? P.hullWhite : hullPaint
      s.quad(s.vertex(near[k], normal, paint), s.vertex(far[k], normal, paint), s.vertex(far[k + 1], normal, paint), s.vertex(near[k + 1], normal, paint))
    }
    for (const side of [0, 5]) limb(s, near[side], far[side], 0.005, 0.005, 4, P.timberDark)
  }
  const put = placer(s, 0, at)
  put([-0.068, 0.068], [0.004, 0.056], [-0.244, -0.236], P.timberDark)
  put([-0.055, 0.055], [0.014, 0.02], [-0.23, 0.1], P.timberDeck)
  for (const z of [-0.15, -0.02, 0.1]) put([-0.075, 0.075], [0.04, 0.048], [z - 0.015, z + 0.015], P.teak)
}

/** A gull at rest. */
function gull(s: Sculptor, at: Vector3, heading: number): void {
  const forward = new Vector3(Math.sin(heading), 0, Math.cos(heading))
  const point = (along: number, up: number) => at.clone().addScaledVector(forward, along).add(new Vector3(0, up, 0))
  limb(s, point(-0.03, 0.022), point(0.016, 0.03), 0.004, 0.013, 6, P.hullWhite)
  limb(s, point(0.016, 0.03), point(0.026, 0.044), 0.013, 0.008, 6, P.hullWhite)
  limb(s, point(0.026, 0.044), point(0.04, 0.042), 0.008, 0.001, 5, P.timberDeck)
  leaf(s, point(0.016, 0.04), point(-0.046, 0.026), 0.034, P.terraceStone)
  limb(s, point(0, 0), point(0, 0.022), 0.003, 0.003, 3, P.timberDeck)
}

/** The harbour edge beside the square, with a boat, bollards and lobster pots. */
export function harbour(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.005 : 0)
  put([1.0, 1.42], [0.05, WATER], [-1.42, 1.42], P.poolWater, { bevel: 0, glow: [0.2, 0.2] })
  put([0.92, 1.0], [0.05, 0.115], [-1.42, 1.42], P.bladeStone)
  coble(s, new Matrix4().makeRotationY(0.06).setPosition(1.21, WATER - 0.012, 0.62), high)

  const sides = high ? 10 : 6
  const bollards = [-1.1, -0.2, 0.42, 0.96]
  for (const z of bollards) turned(s, [[0.022, 0], [0.018, 0.02], [0.018, 0.05], [0.028, 0.06], [0.02, 0.075], [0.001, 0.078]], new Vector3(0.95, 0.115, z), sides, P.bronze)
  const rope = new CatmullRomCurve3([new Vector3(0.95, 0.16, 0.96), new Vector3(1.05, 0.11, 0.9), new Vector3(1.21, 0.175, 0.86)]).getPoints(high ? 8 : 4)
  rope.slice(1).forEach((p, i) => limb(s, rope[i], p, 0.004, 0.004, 4, P.linen))
  gull(s, new Vector3(0.95, 0.193, -0.2), 1.1)
  gull(s, new Vector3(0.95, 0.193, 0.42), 2.2)

  // lobster pots: bowed hoops over a slatted base, stacked on the quay
  const pots: [number, number, number, number][] = [[0.76, 0.1, -0.62, 0.1], [0.76, 0.1, -0.44, -0.08], [0.77, 0.19, -0.53, 0.2], [0.75, 0.1, -0.85, 0.5]]
  for (const [x, y, z, turn] of pots) {
    const at = new Matrix4().makeRotationY(turn).setPosition(x, y, z)
    const slat = placer(s, 0, at)
    slat([-0.1, 0.1], [0, 0.01], [-0.055, 0.055], P.timberDark)
    for (const hoop of [-0.095, 0, 0.095]) {
      const arc = Array.from({ length: 6 }, (_, i) => new Vector3(hoop, Math.sin((i / 5) * Math.PI) * 0.082, Math.cos((i / 5) * Math.PI) * 0.052).applyMatrix4(at))
      arc.slice(1).forEach((p, i) => limb(s, arc[i], p, 0.005, 0.005, 4, creel))
    }
    for (let i = 1; i < 5; i++) {
      const a = (i / 5) * Math.PI
      slat([-0.1, 0.1], [Math.sin(a) * 0.082 - 0.003, Math.sin(a) * 0.082 + 0.003], [Math.cos(a) * 0.052 - 0.003, Math.cos(a) * 0.052 + 0.003], creel)
    }
  }
}

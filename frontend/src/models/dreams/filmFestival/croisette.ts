import { Matrix4, Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'
import { black, render, steel } from './finishes'

const chairBlue = finish('#6d78a6', 0.6)
const canvas = finish('#d9cbd2', 0.9)

/** One of the blue chairs that line the Croisette, facing the sea. */
function blueChair(s: Sculptor, x: number, z: number, turn: number): void {
  const at = new Matrix4().makeRotationY(turn).setPosition(x, 0.1, z)
  const put = placer(s, 0, at)
  put([-0.035, 0.035], [0.05, 0.056], [-0.032, 0.036], chairBlue)
  for (const y of [0.075, 0.094, 0.113]) put([-0.035, 0.035], [y, y + 0.012], [-0.044, -0.038], chairBlue)
  for (const side of [-0.036, 0.032]) {
    put([side, side + 0.004], [0, 0.126], [-0.042, -0.036], chairBlue)
    put([side, side + 0.004], [0, 0.08], [0.028, 0.034], chairBlue)
    put([side, side + 0.004], [0.077, 0.083], [-0.04, 0.034], chairBlue)
  }
}

/** The director's folding chair, with a clapperboard leaning on it. */
function directorsChair(s: Sculptor, x: number, z: number, turn: number): void {
  const at = new Matrix4().makeRotationY(turn).setPosition(x, 0.1, z)
  const put = placer(s, 0, at)
  const strut = (x0: number, y0: number, x1: number, y1: number, depth: number) =>
    limb(s, new Vector3(x0, y0, depth).applyMatrix4(at), new Vector3(x1, y1, depth).applyMatrix4(at), 0.004, 0.004, 4, P.timberDark)
  for (const depth of [-0.04, 0.04]) {
    strut(-0.05, 0, 0.05, 0.09, depth)
    strut(0.05, 0, -0.05, 0.09, depth)
  }
  put([-0.052, 0.052], [0.088, 0.094], [-0.044, 0.044], canvas)
  for (const side of [-1, 1]) {
    put([side * 0.054 - 0.004, side * 0.054 + 0.004], [0.086, 0.215], [-0.046, -0.038], P.timberDark)
    put([side * 0.054 - 0.006, side * 0.054 + 0.006], [0.135, 0.143], [-0.046, 0.046], P.timberDark)
    put([side * 0.054 - 0.004, side * 0.054 + 0.004], [0.086, 0.135], [0.036, 0.044], P.timberDark)
  }
  put([-0.054, 0.054], [0.16, 0.208], [-0.045, -0.04], canvas)

  const slate = at.clone().multiply(new Matrix4().makeRotationX(-0.25).setPosition(0.012, 0.004, 0.085))
  const board = placer(s, 0, slate)
  board([-0.05, 0.05], [0, 0.066], [0, 0.005], black)
  for (const y of [0.018, 0.036]) board([-0.044, 0.044], [y, y + 0.002], [0.005, 0.0056], canvas)
  const arm = placer(s, 0, slate.clone().multiply(new Matrix4().makeRotationZ(0.22).setPosition(-0.05, 0.07, 0)))
  for (let i = 0; i < 6; i++) arm([i * 0.0167, (i + 1) * 0.0167], [0, 0.013], [0, 0.005], i % 2 ? black : canvas)
}

/** The promenade in front: lamps, sea, blue chairs, and a film lamp trained on the steps. */
export function croisette(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.005 : 0)
  put([-1.42, 1.42], [0.06, 0.103], [1.33, 1.42], P.poolWater, { bevel: 0, glow: [0.2, 0.2] })
  put([-1.42, 1.42], [0.08, 0.112], [1.3, 1.335], render)
  for (const [x, turn] of [[-1.28, 0.15], [-1.17, -0.1], [-0.72, 0.1], [-0.61, -0.12], [1.3, -0.2]]) blueChair(s, x, 1.2, turn)
  directorsChair(s, 1.12, 1.12, -0.5)

  for (const x of [-0.45, 1.05]) {
    const foot = new Vector3(x, 0.1, 0.66)
    turned(s, [[0.022, 0], [0.02, 0.02], [0.008, 0.03], [0.006, 0.42]], foot, high ? 8 : 5, P.bronze)
    turned(s, [[0.005, 0.42], [0.026, 0.44], [0.03, 0.462], [0.022, 0.484], [0.001, 0.494]], foot, high ? 10 : 6, P.bulb)
  }

  // film lamps on stands, barn doors open
  for (const [x, z, turn] of [[-0.52, 1.0, 2.5], [1.1, 0.88, -2.5]]) {
    const at = new Matrix4().makeRotationY(turn).setPosition(x, 0.1, z)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      limb(s, new Vector3(Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06).applyMatrix4(at), new Vector3(0, 0.12, 0).applyMatrix4(at), 0.004, 0.004, 4, steel)
    }
    limb(s, new Vector3(0, 0.1, 0).applyMatrix4(at), new Vector3(0, 0.36, 0).applyMatrix4(at), 0.005, 0.005, 5, steel)
    const lamp = placer(s, 0, at.clone().multiply(new Matrix4().makeRotationX(-0.25).setPosition(0, 0.39, 0)))
    lamp([-0.036, 0.036], [-0.036, 0.036], [-0.04, 0.03], black)
    lamp([-0.03, 0.03], [-0.03, 0.03], [0.03, 0.032], P.bulb)
    lamp([-0.04, 0.04], [0.036, 0.039], [0.03, 0.065], black)
    for (const side of [-0.039, 0.036]) lamp([side, side + 0.003], [-0.036, 0.036], [0.03, 0.065], black)
  }
}

import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import { Sculptor } from '../../sculpt/Sculptor'
import { crew, SKIN } from '../../kit/people/crew'

export const QUAY = 0.16
export const PEOPLE = 0.046

const cloth = finish('#c9b1a6', 0.85)

/** A square parasol with a lamp under it, over a small round table. */
function parasol(s: Sculptor, x: number, z: number, high: boolean): void {
  const at = (y: number) => new Vector3(x, QUAY + y, z)
  limb(s, at(0), at(0.12), 0.003, 0.003, 4, P.bronze)
  limb(s, at(0.1), at(0.13), 0.066, 0.004, 4, high && Math.round(x * 100) % 2 ? cloth : P.linen)
  limb(s, at(0.092), at(0.1), 0.007, 0.007, 5, P.bulb)
  s.add(new CylinderGeometry(0.022, 0.022, 0.004, high ? 10 : 6), P.linen, new Matrix4().setPosition(x, QUAY + 0.035, z))
}

function lampPost(s: Sculptor, x: number, z: number): void {
  limb(s, new Vector3(x, QUAY, z), new Vector3(x, QUAY + 0.17, z), 0.005, 0.0035, 5, P.bronze)
  box(s, [x - 0.01, x + 0.01], [QUAY + 0.168, QUAY + 0.192], [z - 0.01, z + 0.01], P.bulb)
  box(s, [x - 0.013, x + 0.013], [QUAY + 0.192, QUAY + 0.197], [z - 0.013, z + 0.013], P.bronze)
}

/** The little square and the quay that turns the corner of the harbour, with its slipway for the boats. */
export function quay(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  prism(s, [[-1.426, -0.85], [-1.426, -0.3], [-0.92, -0.3], [-0.92, -0.42], [-0.32, -0.42], [-0.32, -0.3], [0.8, -0.3], [0.8, 0.86], [1.426, 0.86], [1.426, -0.85]], 0.06, QUAY, P.litPaving, P.paleStone)
  // the slipway falls from the square into the water
  const slope = new Matrix4().makeRotationX(0.34).setPosition(0, QUAY - 0.003, -0.425)
  box(s, [-0.92, -0.32], [-0.03, 0], [0, 0.34], P.terraceStone, { matrix: slope })
  for (const [x, z] of [[-1.2, -0.4], [-0.98, -0.39], [-0.2, -0.4], [0.02, -0.39], [0.24, -0.4], [0.46, -0.39], [0.9, -0.12], [0.89, 0.08]]) parasol(s, x, z, high)
  for (const [x, z] of [[-1.36, -0.33], [-0.27, -0.33], [0.62, -0.33], [0.83, 0.3], [0.83, 0.62], [1.36, 0.82]]) lampPost(s, x, z)
  if (!high) return
  for (const [x, z] of [[0.82, 0.02], [0.82, 0.48], [0.82, 0.8], [0.3, -0.31]]) limb(s, new Vector3(x, QUAY, z), new Vector3(x, QUAY + 0.018, z), 0.007, 0.01, 6, P.bronze)

  const strollers = new Sculptor()
  const walk = (x: number, z: number, facing: number, skin: number, shirt = P.linen) =>
    crew(strollers, { at: new Vector3(x / PEOPLE, 0, z / PEOPLE), facing, arms: 0.2, shirt, skin: SKIN[skin] }, detail)
  walk(-0.7, -0.46, 0.4, 0)
  walk(-0.66, -0.47, 0.2, 1, cloth)
  walk(0.92, 0.5, -1.4, 2)
  walk(0.34, -0.35, 1.2, 1)
  walk(1.1, 0.78, -0.6, 0, P.upholstery)
  s.append(strollers, new Matrix4().makeScale(PEOPLE, PEOPLE, PEOPLE).setPosition(0, QUAY, 0))
}

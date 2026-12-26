import { Matrix4, SphereGeometry, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import { linen, upholstery } from '../../sculpt/palette'
import { Sculptor } from '../../sculpt/Sculptor'

export const SKIN = [finish('#a4776c', 0.7), finish('#7d5650', 0.7), finish('#c39a8e', 0.7)] as const

export interface Figure {
  /** Feet for someone standing, the seat for someone sitting. Metres. */
  at: Vector3
  /** The way they face, as a turn from +z. */
  facing: number
  pose?: 'stand' | 'sit'
  /** How far the body leans forward. */
  lean?: number
  /** How far the arms are raised from hanging straight down. */
  arms?: number
  shirt?: Finish
  trousers?: Finish
  skin?: Finish
}

function ball(s: Sculptor, centre: Vector3, radii: Vector3, high: boolean, material: Finish): void {
  s.add(new SphereGeometry(1, high ? 8 : 5, high ? 6 : 3), material, new Matrix4().makeScale(...radii.toArray()).setPosition(centre))
}

/** A small, faceless person of ordinary height, in metres. */
export function crew(target: Sculptor, place: Figure, detail: Detail): void {
  const { at, facing, pose = 'stand', lean = 0, arms = 0.3, shirt = linen, trousers = upholstery, skin = SKIN[0] } = place
  const high = detail === 'high'
  const s = new Sculptor()
  const hip = pose === 'stand' ? 0.9 : 0.12
  const up = (reach: number, across = 0) => new Vector3(across, hip + Math.cos(lean) * reach, Math.sin(lean) * reach)
  for (const side of [-1, 1]) {
    const thigh = new Vector3(side * 0.1, hip, 0)
    const knee = pose === 'stand' ? new Vector3(side * 0.12, 0.45, 0.04) : new Vector3(side * 0.13, hip + 0.02, 0.45)
    const foot = pose === 'stand' ? new Vector3(side * 0.14, 0, 0) : new Vector3(side * 0.13, -0.38, 0.5)
    if (!high) {
      limb(s, thigh, foot, 0.11, 0.08, 3, trousers)
      continue
    }
    limb(s, thigh, knee, 0.1, 0.08, 6, trousers)
    limb(s, knee, foot, 0.08, 0.06, 6, trousers)
    const shoulder = up(0.5, side * 0.2)
    const reach = new Vector3(side * 0.1, -Math.cos(arms), Math.sin(arms)).multiplyScalar(0.55)
    limb(s, shoulder, shoulder.clone().add(reach), 0.065, 0.05, 6, skin)
  }
  ball(s, up(0.3), new Vector3(0.24, 0.36, 0.16), high, shirt)
  ball(s, up(0.78), new Vector3(0.13, 0.15, 0.14), high, skin)
  target.append(s, new Matrix4().makeRotationY(facing).setPosition(at))
}

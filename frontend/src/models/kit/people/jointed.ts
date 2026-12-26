import { IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import type { Sculptor } from '../../sculpt/Sculptor'
import { loft } from '../shapes/loft'

type Joint = readonly [x: number, y: number, z: number]

/** A small person described by joints in metres; the left side mirrors the right unless it is given. */
export interface Pose {
  hips: Joint
  chest: Joint
  head: Joint
  knee: Joint
  foot: Joint
  elbow: Joint
  hand: Joint
}

export interface Clothes {
  coat: Finish
  legs: Finish
  boots: Finish
  hat: Finish
  skin: Finish
}

const v = ([x, y, z]: Joint, side = 1) => new Vector3(x * side, y, z)

export function jointed(s: Sculptor, pose: Pose, clothes: Clothes, high: boolean): void {
  const sides = high ? 6 : 4
  const [hx, hy, hz] = pose.hips
  const [cx, cy, cz] = pose.chest
  loft(s, [[hx, hy - 0.1, hz, 0.15, 0.12], [hx, hy + 0.08, hz, 0.17, 0.13], [(hx + cx) / 2, (hy + cy) / 2, (hz + cz) / 2, 0.16, 0.12], [cx, cy, cz, 0.21, 0.13], [cx, cy + 0.12, cz, 0.12, 0.09]], high ? 8 : 5, clothes.coat)
  for (const side of [-1, 1]) {
    const hip = new Vector3(hx + side * 0.09, hy, hz)
    const shoulder = new Vector3(cx + side * 0.2, cy + 0.03, cz)
    limb(s, hip, v(pose.knee, side), 0.1, 0.075, sides, clothes.legs)
    limb(s, v(pose.knee, side), v(pose.foot, side), 0.075, 0.06, sides, clothes.boots)
    limb(s, v(pose.foot, side), v(pose.foot, side).add(new Vector3(0, -0.02, 0.17)), 0.055, 0.045, sides, clothes.boots)
    limb(s, shoulder, v(pose.elbow, side), 0.07, 0.055, sides, clothes.coat)
    limb(s, v(pose.elbow, side), v(pose.hand, side), 0.055, 0.045, sides, clothes.coat)
  }
  const head = new IcosahedronGeometry(1, high ? 1 : 0)
  const [x, y, z] = pose.head
  s.add(head, clothes.skin, new Matrix4().makeScale(0.1, 0.125, 0.115).setPosition(x, y, z))
  s.add(head, clothes.hat, new Matrix4().makeScale(0.12, 0.11, 0.135).setPosition(x, y + 0.05, z - 0.015))
}

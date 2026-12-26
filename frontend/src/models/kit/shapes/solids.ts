import { CylinderGeometry, IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import type { Sculptor } from '../../sculpt/Sculptor'

export type Point = readonly [x: number, y: number, z: number]

export function ball(s: Sculptor, at: Point, size: number | Point, detail: number, finish: Finish): void {
  const [x, y, z] = typeof size === 'number' ? [size, size, size] : size
  s.add(new IcosahedronGeometry(1, detail), finish, new Matrix4().makeScale(x, y, z).setPosition(...at))
}

/** A closed upright drum or cone standing on y. */
export function drum(s: Sculptor, [x, y, z]: Point, bottom: number, top: number, height: number, sides: number, finish: Finish): void {
  s.add(new CylinderGeometry(top, bottom, height, sides, 1), finish, new Matrix4().setPosition(x, y + height / 2, z))
}

export function rod(s: Sculptor, from: Point, to: Point, radius: number, finish: Finish, sides = 5): void {
  limb(s, new Vector3(...from), new Vector3(...to), radius, radius, sides, finish)
}

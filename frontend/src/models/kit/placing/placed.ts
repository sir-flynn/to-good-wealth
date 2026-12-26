import { Matrix4, Vector3 } from 'three'
import { Sculptor } from '../../sculpt/Sculptor'

/** Sculpts a part around its own origin, then sets it down in the model. The matrix must scale evenly. */
export function placed(s: Sculptor, matrix: Matrix4, sculpt: (part: Sculptor) => void): void {
  const part = new Sculptor()
  sculpt(part)
  s.append(part, matrix)
}

/** Where a part stands, which way it faces and its size. */
export function stand([x, y, z]: readonly [number, number, number], { yaw = 0, scale = 1 }: { yaw?: number; scale?: number } = {}): Matrix4 {
  return new Matrix4().makeRotationY(yaw).scale(new Vector3(scale, scale, scale)).setPosition(x, y, z)
}

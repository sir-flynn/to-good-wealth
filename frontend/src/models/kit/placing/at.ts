import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

interface Turn {
  yaw?: number
  pitch?: number
  roll?: number
}

/** Where a part stands, how large it is and which way it faces. */
export function at(x: number, y: number, z: number, scale = 1, { yaw = 0, pitch = 0, roll = 0 }: Turn = {}): Matrix4 {
  return new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ')), new Vector3(scale, scale, scale))
}

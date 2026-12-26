import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

/** Moves a part into place: a turn about the vertical (or any Euler angles) and an even or uneven scale. */
export function place(x: number, y: number, z: number, turn: number | Euler = 0, scale: number | Vector3 = 1): Matrix4 {
  const euler = typeof turn === 'number' ? new Euler(0, turn, 0) : turn
  const size = typeof scale === 'number' ? new Vector3(scale, scale, scale) : scale
  return new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(euler), size)
}

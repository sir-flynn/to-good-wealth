import { Quaternion, Vector3 } from 'three'

export const DIE_SIZE = 0.36

const UP = new Vector3(0, 1, 0)

/** Which way each value faces on the unturned die; opposite faces add up to seven. */
export const FACES: { value: number; normal: Vector3 }[] = [
  { value: 1, normal: new Vector3(0, 1, 0) },
  { value: 6, normal: new Vector3(0, -1, 0) },
  { value: 3, normal: new Vector3(1, 0, 0) },
  { value: 4, normal: new Vector3(-1, 0, 0) },
  { value: 2, normal: new Vector3(0, 0, 1) },
  { value: 5, normal: new Vector3(0, 0, -1) },
]

const hash = (seq: number, index: number, salt: number) => {
  const v = Math.sin(seq * 127.1 + index * 311.7 + salt * 74.7) * 43758.5453
  return v - Math.floor(v)
}

export function upwardFace(q: Quaternion): number {
  let best = FACES[0]
  let height = -Infinity
  for (const face of FACES) {
    const y = face.normal.clone().applyQuaternion(q).y
    if (y > height) [best, height] = [face, y]
  }
  return best.value
}

function restingTurn(seq: number, index: number, value: number): Quaternion {
  const face = FACES.find(f => f.value === value) ?? FACES[0]
  const yaw = new Quaternion().setFromAxisAngle(UP, (hash(seq, index, 1) - 0.5) * 1.5)
  return yaw.multiply(new Quaternion().setFromUnitVectors(face.normal, UP))
}

/** Three shrinking bounces, landing for good at t = 1. */
function bounce(t: number): number {
  const arcs: [number, number, number][] = [[-0.38, 0.38, 1.7], [0.38, 0.72, 0.42], [0.72, 1, 0.1]]
  const arc = arcs.find(([, end]) => t < end)
  if (!arc) return 0
  const u = (t - arc[0]) / (arc[1] - arc[0])
  return 4 * u * (1 - u) * arc[2]
}

const spread = (count: number, index: number): [number, number] =>
  count === 1 ? [0, 0] : [(index - (count - 1) / 2) * 0.56, count === 3 && index === 1 ? 0.24 : -0.1]

/** Writes the pose of one die, relative to the middle of its deck, at fraction t of the throw. */
export function dicePose(
  seq: number, index: number, count: number, value: number, t: number, position: Vector3, turn: Quaternion,
): void {
  const left = 1 - Math.min(1, t)
  const axis = new Vector3(hash(seq, index, 2) - 0.5, 0.25, -0.5 - hash(seq, index, 3)).normalize()
  turn.copy(restingTurn(seq, index, value))
  turn.premultiply(new Quaternion().setFromAxisAngle(axis, left ** 1.6 * (9 + hash(seq, index, 4) * 4)))
  const [x, z] = spread(count, index)
  const slide = left ** 1.8
  const reach = FACES.reduce((sum, f) => sum + Math.abs(f.normal.clone().applyQuaternion(turn).y), 0) / 2
  position.set(
    x - slide * 1.5,
    bounce(Math.min(1, t)) + (reach * DIE_SIZE) / 2,
    z + slide * (0.9 + hash(seq, index, 5) * 0.5),
  )
}

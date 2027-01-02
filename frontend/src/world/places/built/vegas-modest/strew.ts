import { type Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { ballOf, type Collector, type Placing } from '../../kit/parts'
import type { Shape } from '../../kit/shape'
import type { PlaceDetail } from '../../detail'
import type { Fine } from './plants'

/** How much a level can carry: shares of everything that is strewn, how finely it is made, and how close the net of the ground is, in metres. */
export interface Plenty { share: number; near: Fine; usual: Fine; grid: number }
export const plentyOf = ({ shadows, garden, corners }: PlaceDetail): Plenty => (garden === 'whole'
  ? corners ? { share: 1.35, near: 2, usual: 1, grid: 1 } : { share: 1, near: 2, usual: 1, grid: 1.25 }
  : shadows ? { share: 0.5, near: 1, usual: 0, grid: 2 } : { share: 0.26, near: 0, usual: 0, grid: 2.8 })

export interface Lie { at: readonly [u: number, y: number, v: number]; size: number | readonly [x: number, y: number, z: number]; turn?: number; lean?: readonly [x: number, z: number]; colour?: Color }

/** Sets many of one shape down, each turned, leaning and stretched in its own way. */
export function strew(to: Collector, key: string, make: () => Shape, lies: readonly Lie[], about: Omit<Placing, 'frame'>) {
  if (!lies.length) return
  const shape = to.shape(key, make)
  const [matrix, turn, euler, at, size] = [new Matrix4(), new Quaternion(), new Euler(), new Vector3(), new Vector3()]
  const matrices = new Float32Array(lies.length * 16)
  const colours = new Float32Array(lies.length * 3).fill(1)
  lies.forEach((lie, i) => {
    const { lean: [x, z] = [0, 0], size: s } = lie
    matrix.compose(at.set(...lie.at), turn.setFromEuler(euler.set(x, lie.turn ?? 0, z, 'XZY')), typeof s === 'number' ? size.setScalar(s) : size.set(...s)).toArray(matrices, i * 16)
    lie.colour?.toArray(colours, i * 3)
  })
  const crowd = { count: lies.length, matrices, colours }
  to.model.parts.push({ ...about, frame: 'building', shape, crowd, ball: ballOf(to.model.shapes[shape], crowd) })
}

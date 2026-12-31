import type { BufferGeometry } from 'three'

export interface Values { array: Float32Array<ArrayBuffer>; size: number }
/** The middle and radius of the ball round something. */
export type Ball = [x: number, y: number, z: number, radius: number]

/** A shape as plain arrays, which a worker can hand to the page without copying them. */
export interface Shape {
  attributes: Record<string, Values>
  index: Uint32Array<ArrayBuffer> | null
  ball: Ball
}

export const values = (numbers: ArrayLike<number>, size: number): Values => ({ array: Float32Array.from(numbers), size })

/** As three.js finds it: about the middle of the box, so that nothing is left out of the picture that three would keep. */
export function ballRound(points: ArrayLike<number>): Ball {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < points.length; i++) {
    low[i % 3] = Math.min(low[i % 3], points[i])
    high[i % 3] = Math.max(high[i % 3], points[i])
  }
  const [x, y, z] = low.map((from, i) => (from + high[i]) / 2)
  let far = 0
  for (let i = 0; i < points.length; i += 3) far = Math.max(far, Math.hypot(points[i] - x, points[i + 1] - y, points[i + 2] - z))
  return [x, y, z, far]
}

export const shapeOf = (attributes: Record<string, Values>, index: ArrayLike<number> | null = null): Shape =>
  ({ attributes, index: index && Uint32Array.from(index), ball: ballRound(attributes.position.array) })

/** Takes a shape three.js has made, keeping only what its material reads. */
export function fromGeometry(geometry: BufferGeometry, names = Object.keys(geometry.attributes)): Shape {
  const attributes = Object.fromEntries(names.map((name) => {
    const { array, itemSize } = geometry.attributes[name]
    return [name, values(array, itemSize)]
  }))
  return shapeOf(attributes, geometry.index?.array)
}

export const trianglesIn = ({ attributes: { position }, index }: Shape) => (index ? index.length : position.array.length / position.size) / 3

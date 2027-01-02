import type { BufferGeometry } from 'three'

/** So many numbers for each point. What `packed` has made smaller holds shares of one in whole numbers, and four places for every three. */
export interface Values { array: Float32Array<ArrayBuffer> | Int16Array<ArrayBuffer> | Uint16Array<ArrayBuffer>; size: number; whole?: true }
/** The middle and radius of the ball round something. */
export type Ball = [x: number, y: number, z: number, radius: number]

/** A shape as plain arrays, which a worker can hand to the page without copying them. */
export interface Shape {
  attributes: Record<string, Values>
  index: Uint32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | null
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

/** Places for each point in what has been packed, as graphics cards take them by fours. */
export const SLOTS = 4
/** Shares from nought or from minus one to one as whole numbers of 16 bits, or as they were if any is more than that. */
function small(given: Values, signed: boolean): Values {
  const { array, size } = given
  if (given.whole || size !== 3 || !array.every((value) => value <= 1.0001 && value >= (signed ? -1.0001 : 0))) return given
  const count = array.length / size
  const [to, most] = signed ? [new Int16Array(count * SLOTS), 32767] : [new Uint16Array(count * SLOTS), 65535]
  for (let i = 0; i < count; i++) for (let j = 0; j < size; j++) to[i * SLOTS + j] = Math.round(Math.max(-1, Math.min(1, array[i * size + j])) * most)
  return { array: to, size, whole: true }
}

/** How many points back one is looked for that is the same in all. */
const BACK = 5
/** A face with four corners is drawn as two triangles, and comes as six points, two of them twice. Here each is kept once. */
function joined({ attributes, index }: Shape): Pick<Shape, 'attributes' | 'index'> {
  if (index) return { attributes, index }
  const all = Object.values(attributes)
  const count = attributes.position.array.length / 3
  const same = (a: number, b: number) => all.every(({ array, size }) => {
    for (let i = 0; i < size; i++) if (array[a * size + i] !== array[b * size + i]) return false
    return true
  })
  const [kept, order] = [[] as number[], new Uint32Array(count)]
  for (let i = 0; i < count; i++) {
    let j = Math.max(0, i - BACK)
    while (j < i && !same(i, j)) j++
    order[i] = j < i ? order[j] : kept.push(i) - 1
  }
  const only = ({ array, size }: Values): Values => {
    const some = new Float32Array(kept.length * size)
    kept.forEach((i, at) => { for (let j = 0; j < size; j++) some[at * size + j] = array[i * size + j] })
    return { array: some, size }
  }
  return kept.length > count * 0.9 ? { attributes, index } : { attributes: Object.fromEntries(Object.entries(attributes).map(([name, each]) => [name, only(each)])), index: order }
}

/** The same shape in far less memory: no point twice in one face, and ways, colours and the order of its points in 16 bits, which is finer than anybody can see. */
export function packed(shape: Shape): Shape {
  const { attributes, index } = joined(shape)
  const points = attributes.position.array.length / 3
  return {
    attributes: Object.fromEntries(Object.entries(attributes).map(([name, each]) => [name, name === 'normal' ? small(each, true) : name === 'color' ? small(each, false) : each])),
    index: index && points < 65535 ? Uint16Array.from(index) : index, // the very last number has a meaning of its own to a card
    ball: shape.ball,
  }
}

export const trianglesIn = ({ attributes: { position }, index }: Shape) => (index ? index.length : position.array.length / position.size) / 3

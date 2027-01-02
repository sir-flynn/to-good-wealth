import { BufferAttribute, BufferGeometry, Color, type Vector3 } from 'three'
import { fromGeometry, type Shape, shapeOf, values } from '../../kit/shape'

const TONE = new Color()
const tones = new Map<string, readonly [number, number, number]>()
/** A colour as the finishes read it. */
export function rgb(hex: string) {
  let found = tones.get(hex)
  if (!found) tones.set(hex, found = TONE.set(hex).toArray() as [number, number, number])
  return found
}
export const mix = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * Math.min(1, Math.max(0, t))) as [number, number, number]

interface Spun { p: Vector3 | readonly [number, number, number]; colour: readonly [number, number, number]; metres?: readonly [number, number] }

/** A cloth of so many squares by so many, each corner asked for by its shares of the way across and up. It faces whoever sees across run right and up run up. */
export function sheet(across: number, up: number, at: (s: number, t: number) => Spun): Shape {
  const [position, color, metres]: number[][] = [[], [], []]
  for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
    const { p, colour, metres: m = [0, 0] } = at(i / across, j / up)
    position.push(...p)
    color.push(...colour)
    metres.push(...m)
  }
  const index: number[] = []
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    const n = j * (across + 1) + i
    index.push(n, n + 1, n + across + 2, n, n + across + 2, n + across + 1)
  }
  const made = new BufferGeometry().setAttribute('position', new BufferAttribute(Float32Array.from(position), 3)).setIndex(index)
  made.computeVertexNormals()
  const shape = fromGeometry(made)
  Object.assign(shape.attributes, { color: values(color, 3), metres: values(metres, 2) })
  return shape
}

/** Several shapes of the same attributes as one. */
export function joined(shapes: readonly Shape[]): Shape {
  const names = Object.keys(shapes[0].attributes)
  const index: number[] = []
  let from = 0
  for (const { index: own, attributes: { position } } of shapes) {
    const count = position.array.length / 3
    for (const i of own ?? Array.from({ length: count }, (_, n) => n)) index.push(from + i)
    from += count
  }
  return shapeOf(Object.fromEntries(names.map((name) => [name, values(shapes.flatMap(({ attributes }) => [...attributes[name].array]), shapes[0].attributes[name].size)])), index)
}

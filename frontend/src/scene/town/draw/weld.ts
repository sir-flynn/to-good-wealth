import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three'
import { PARTS, type Bag, type Part } from '../kit/bag'

/** Numbers to a metre in the stored corners. A town's mesh is made smaller by as much. */
export const FINE = 256

export interface Welded {
  position: Int16Array
  normal: Int8Array
  ink: Uint8Array
  uv: Int16Array
  info: Int16Array
  index: Uint16Array | Uint32Array
  /** Where each bag's parts begin and end in the index, for bringing a new building in. */
  ranges: Record<Part, [start: number, count: number]>[]
}

const short = (value: number) => Math.max(-32768, Math.min(32767, Math.round(value)))

/** Puts bags together as one drawing, in small whole numbers: twenty-eight bytes to a corner. */
export function weld(bags: readonly Bag[]): Welded {
  const corners = bags.reduce((sum, bag) => sum + bag.kinds.length, 0)
  const faces = bags.reduce((sum, bag) => sum + bag.triangles * 3, 0)
  const made: Welded = {
    position: new Int16Array(corners * 4), normal: new Int8Array(corners * 4), ink: new Uint8Array(corners * 4), uv: new Int16Array(corners * 2), info: new Int16Array(corners * 4),
    index: corners > 65535 ? new Uint32Array(faces) : new Uint16Array(faces), ranges: [],
  }
  let [first, at] = [0, 0]
  for (const bag of bags) {
    for (let i = 0; i < bag.kinds.length; i++) {
      const o = first + i
      for (let k = 0; k < 3; k++) {
        made.position[o * 4 + k] = short(bag.positions[i * 3 + k] * FINE)
        made.normal[o * 4 + k] = Math.round(bag.normals[i * 3 + k] * 127)
        made.ink[o * 4 + k] = Math.round(Math.sqrt(Math.min(1, Math.max(0, bag.colours[i * 3 + k]))) * 255)
        made.info[o * 4 + k] = short(bag.infos[i * 4 + k] * 256)
      }
      made.ink[o * 4 + 3] = bag.kinds[i]
      made.info[o * 4 + 3] = short(bag.infos[i * 4 + 3] * 64)
      made.uv[o * 2] = short(bag.places[i * 2] * 128)
      made.uv[o * 2 + 1] = short(bag.places[i * 2 + 1] * 128)
    }
    const range = {} as Welded['ranges'][number]
    for (const part of PARTS) {
      const own = bag.indices[part]
      range[part] = [at, own.length]
      for (let i = 0; i < own.length; i++) made.index[at++] = own[i] + first
    }
    made.ranges.push(range)
    first += bag.kinds.length
  }
  return made
}

export const bytesOf = ({ position, normal, ink, uv, info, index }: Welded) => [position, normal, ink, uv, info, index].reduce((sum, { byteLength }) => sum + byteLength, 0)

export function geometryOf({ position, normal, ink, uv, info, index }: Welded) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 4))
  geometry.setAttribute('normal', new BufferAttribute(normal, 4, true))
  geometry.setAttribute('ink', new BufferAttribute(ink, 4, true))
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.setAttribute('info', new BufferAttribute(info, 4))
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.boundingSphere = new Sphere(new Vector3(0, 8 * FINE, 0), 78 * FINE)
  return geometry
}

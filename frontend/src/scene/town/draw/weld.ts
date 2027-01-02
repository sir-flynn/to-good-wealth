import { PARTS, type Bag, type Part } from '../kit/bag'
import { BLOCKS } from '../weights'

/** Numbers to a metre in the stored corners. A town's mesh is made smaller by as much. */
export const FINE = 256

export interface Welded {
  position: Int16Array<ArrayBuffer>
  normal: Int8Array<ArrayBuffer>
  ink: Uint8Array<ArrayBuffer>
  uv: Int16Array<ArrayBuffer>
  info: Int16Array<ArrayBuffer>
  index: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>
  /** Where each bag's parts begin and end in the index, for bringing a new building in. */
  ranges: Record<Part, [start: number, count: number]>[]
  /** The corner after the last of each bag's. */
  ends: number[]
}

const short = (value: number) => Math.max(-32768, Math.min(32767, Math.round(value)))

/** Puts bags together as one drawing, in small whole numbers: twenty-eight bytes to a corner. */
export function weld(bags: readonly Bag[]): Welded {
  const corners = bags.reduce((sum, bag) => sum + bag.kinds.length, 0)
  const faces = bags.reduce((sum, bag) => sum + bag.triangles * 3, 0)
  const made: Welded = {
    position: new Int16Array(corners * 4), normal: new Int8Array(corners * 4), ink: new Uint8Array(corners * 4), uv: new Int16Array(corners * 2), info: new Int16Array(corners * 4),
    index: corners > 65535 ? new Uint32Array(faces) : new Uint16Array(faces), ranges: [], ends: [],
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
    made.ends.push(first)
  }
  return made
}

/** Puts drawings that have been welded already together as one, just as if all their bags had been welded at once. */
export function join(meshes: readonly Welded[]): Welded {
  const corners = meshes.reduce((sum, { ink }) => sum + ink.length / 4, 0)
  const faces = meshes.reduce((sum, { index }) => sum + index.length, 0)
  const made: Welded = {
    position: new Int16Array(corners * 4), normal: new Int8Array(corners * 4), ink: new Uint8Array(corners * 4), uv: new Int16Array(corners * 2), info: new Int16Array(corners * 4),
    index: corners > 65535 ? new Uint32Array(faces) : new Uint16Array(faces), ranges: [], ends: [],
  }
  let [first, at] = [0, 0]
  for (const { position, normal, ink, uv, info, index, ranges, ends } of meshes) {
    made.position.set(position, first * 4)
    made.normal.set(normal, first * 4)
    made.ink.set(ink, first * 4)
    made.uv.set(uv, first * 2)
    made.info.set(info, first * 4)
    for (let i = 0; i < index.length; i++) made.index[at + i] = index[i] + first
    for (const range of ranges) made.ranges.push(Object.fromEntries(Object.entries(range).map(([part, [start, count]]) => [part, [start + at, count]])) as Welded['ranges'][number])
    for (const end of ends) made.ends.push(end + first)
    first += ink.length / 4
    at += index.length
  }
  return made
}

/** Where the two pieces of a block are among those of a town, as `piecesOf` has them: what is owned on it, and its neighbours. */
export const piecesOn = (block: number) => [2 + block, 2 + BLOCKS + block] as const

/** The highest corner in each of these stretches of bags, in metres, and never less than `least` of each. */
export function topsOf({ position, ends }: Pick<Welded, 'position' | 'ends'>, bags: readonly (readonly number[])[], least: readonly number[]): number[] {
  return bags.map((some, i) => {
    let top = least[i] * FINE
    for (const bag of some) for (let corner = bag ? ends[bag - 1] : 0; corner < ends[bag]; corner++) top = Math.max(top, position[corner * 4 + 1])
    return top / FINE
  })
}

export const bytesOf = ({ position, normal, ink, uv, info, index }: Welded) => [position, normal, ink, uv, info, index].reduce((sum, { byteLength }) => sum + byteLength, 0)

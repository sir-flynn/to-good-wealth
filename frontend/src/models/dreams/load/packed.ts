import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three'
import type { ModelGeometry } from '../../sculpt/model'

type Values = Float32Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>
export interface PackedPart {
  attributes: { name: string; values: Values; size: number; normalized?: boolean }[]
  index: Values | null
  /** The middle and radius of the sphere around it. */
  bounds: [number, number, number, number]
  notes: BufferGeometry['userData']
}
/** A model as plain arrays, which a worker can hand over without copying them. */
export interface PackedModel { solid: PackedPart; glass: PackedPart | null }

export function packPart(geometry: BufferGeometry): PackedPart {
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  const { center, radius } = geometry.boundingSphere!
  return {
    attributes: Object.entries(geometry.attributes).map(([name, { array, itemSize, normalized }]) => ({ name, values: array as Values, size: itemSize, normalized })),
    index: geometry.index && (geometry.index.array as Values),
    bounds: [...center.toArray(), radius],
    notes: geometry.userData,
  }
}

export function unpackPart({ attributes, index, bounds: [x, y, z, radius], notes }: PackedPart): BufferGeometry {
  const geometry = new BufferGeometry()
  for (const { name, values, size, normalized } of attributes) geometry.setAttribute(name, new BufferAttribute(values, size, normalized))
  if (index) geometry.setIndex(new BufferAttribute(index, 1))
  geometry.boundingSphere = new Sphere(new Vector3(x, y, z), radius)
  geometry.userData = notes
  return geometry
}

export const pack = ({ solid, glass }: ModelGeometry): PackedModel => ({ solid: packPart(solid), glass: glass && packPart(glass) })

export const unpack = ({ solid, glass }: PackedModel): ModelGeometry => ({ solid: unpackPart(solid), glass: glass && unpackPart(glass) })

/** The memory that changes hands with packed parts. */
export const buffersOf = (...parts: (PackedPart | null)[]): ArrayBuffer[] =>
  parts.flatMap((part) => (part ? [...(part.index ? [part.index.buffer] : []), ...part.attributes.map(({ values }) => values.buffer)] : []))

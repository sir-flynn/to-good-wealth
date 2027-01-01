import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import { type Ball, type Shape, trianglesIn } from './shape'

/** Along the map, or turned with the building. */
export type Frame = 'map' | 'building'
/**
 * What may be left out, and when. Lamps and windows are never on this list.
 * - `wood`: trees so far from the building that some may be missed while the camera moves
 * - `detail`: people, cars and flower beds, which are less than a dot across from afar
 */
export type Spare = 'wood' | 'detail'

/** Many of one shape. */
export interface Crowd {
  count: number
  matrices: Float32Array<ArrayBuffer>
  colours: Float32Array<ArrayBuffer> | null
}

/** One thing to be drawn in one go. */
export interface Part {
  name: string
  frame: Frame
  /** The material it is made of: see kit/finishes. */
  finish: string
  /** Its key in the model's shapes. */
  shape: string
  /** Drawn in this simpler shape from more than so many metres away. */
  afar?: { shape: string; beyond: number }
  crowd?: Crowd
  /** Round all of it, crowd and all. */
  ball: Ball
  spare?: Spare
  /** Spread all round the building, so that much of it is behind the camera. */
  wood?: boolean
  casts?: boolean
  receives?: boolean
  /** Left out of water that is a true mirror, where nobody would miss it: what is small, far from the water, or hidden by what stands before it. */
  unmirrored?: boolean
  /** Darkens no corner, though its finish would: see `loose` in finishes/patch.ts. */
  loose?: boolean
}

/** Everything that stands at a place, before the graphics card has any of it. */
export interface Model { shapes: Record<string, Shape>; parts: Part[] }

export interface Stand { at: readonly [x: number, y: number, z: number]; turn?: number; size?: number | readonly [x: number, y: number, z: number]; colour?: Color }

const UP = new Vector3(0, 1, 0)

/** Sets many of one shape down, each where it stands. */
export function crowdOf(stands: Stand[]): Crowd {
  const [matrix, turn, at, size] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()]
  const matrices = new Float32Array(stands.length * 16)
  const colours = stands.some(({ colour }) => colour) ? new Float32Array(stands.length * 3).fill(1) : null
  stands.forEach((stand, i) => {
    const { size: s = 1, colour } = stand
    size.set(...(typeof s === 'number' ? [s, s, s] as const : s))
    matrix.compose(at.set(...stand.at), turn.setFromAxisAngle(UP, stand.turn ?? 0), size).toArray(matrices, i * 16)
    if (colours && colour) colour.toArray(colours, i * 3)
  })
  return { count: stands.length, matrices, colours }
}

/** The ball round a crowd: round the balls of all who are in it. */
export function ballOf({ ball: [x, y, z, radius] }: Shape, { count, matrices }: Crowd): Ball {
  const matrix = new Matrix4()
  const middles = Array.from({ length: count }, (_, i) => {
    matrix.fromArray(matrices, i * 16)
    return { at: new Vector3(x, y, z).applyMatrix4(matrix), radius: radius * matrix.getMaxScaleOnAxis() }
  })
  const low = new Vector3(Infinity, Infinity, Infinity)
  const high = low.clone().negate()
  for (const { at } of middles) {
    low.min(at)
    high.max(at)
  }
  const middle = low.add(high).multiplyScalar(0.5)
  return [...middle.toArray(), middles.reduce((most, each) => Math.max(most, each.at.distanceTo(middle) + each.radius), 0)] // a wood may have more of them than a function takes
}

export type Placing = Omit<Part, 'shape' | 'ball' | 'crowd'>

/** Collects a place's parts and shapes under names of their own. */
export class Collector {
  readonly model: Model = { shapes: {}, parts: [] }

  /** Something there is one of. */
  add(shape: Shape, about: Placing) {
    const key = `${about.frame} ${about.name} ${this.model.parts.length}`
    this.model.shapes[key] = shape
    this.model.parts.push({ ...about, shape: key, ball: shape.ball })
  }

  /** Shares one shape between crowds, under a name of its own. */
  shape(key: string, make: () => Shape): string {
    this.model.shapes[key] ??= make()
    return key
  }

  crowd(shape: string, stands: Stand[], about: Placing) {
    if (!stands.length) return
    const crowd = crowdOf(stands)
    this.model.parts.push({ ...about, shape, crowd, ball: ballOf(this.model.shapes[shape], crowd) })
  }

  /** Whatever is laid meanwhile is left out of water that is a true mirror. */
  unmirrored(lay: () => void) {
    const before = this.model.parts.length
    lay()
    for (const part of this.model.parts.slice(before)) part.unmirrored = true
  }
}

export const trianglesOf = ({ shapes, parts }: Model, chosen: (part: Part) => boolean = () => true, afar = false) => parts.filter(chosen)
  .reduce((sum, { shape, afar: far, crowd }) => sum + trianglesIn(shapes[afar && far ? far.shape : shape]) * (crowd?.count ?? 1), 0)

/** The memory that changes hands with a model. */
export const buffersOf = ({ shapes, parts }: Model): ArrayBuffer[] => [
  ...Object.values(shapes).flatMap(({ attributes, index }) => [...Object.values(attributes).map(({ array }) => array.buffer), ...(index ? [index.buffer] : [])]),
  ...parts.flatMap(({ crowd }) => (crowd ? [crowd.matrices.buffer, ...(crowd.colours ? [crowd.colours.buffer] : [])] : [])),
]

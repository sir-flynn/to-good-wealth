import { buffersOf, type PackedPart, packPart, unpackPart } from '../../models/dreams/load/packed'
import type { Causeways } from './buildCauseways'
import type { Finish } from './finishes'

/** The causeways as plain arrays, which a worker can hand over without copying them. */
export interface PackedCauseways { stone: [Finish, PackedPart][]; seam: PackedPart; fittings: PackedPart; light: PackedPart }

export function packCauseways({ stone, seam, fittings, light }: Causeways): { made: PackedCauseways; buffers: ArrayBuffer[] } {
  const made: PackedCauseways = { stone: stone.map(([finish, geometry]) => [finish, packPart(geometry)]), seam: packPart(seam), fittings: packPart(fittings), light: packPart(light) }
  return { made, buffers: buffersOf(...made.stone.map(([, part]) => part), made.seam, made.fittings, made.light) }
}

export const unpackCauseways = ({ stone, seam, fittings, light }: PackedCauseways): Causeways => ({
  stone: stone.map(([finish, part]) => [finish, unpackPart(part)]), seam: unpackPart(seam), fittings: unpackPart(fittings), light: unpackPart(light),
})

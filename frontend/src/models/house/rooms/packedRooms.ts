import { type PackedPart, packPart, unpackPart } from '../../dreams/load/packed'
import type { RoomsGeometry } from './build'

export type PackedRooms = Record<keyof RoomsGeometry, PackedPart | null>

export const packRooms = ({ inside, outside, glass }: RoomsGeometry): PackedRooms =>
  ({ inside: inside && packPart(inside), outside: outside && packPart(outside), glass: glass && packPart(glass) })

export const unpackRooms = ({ inside, outside, glass }: PackedRooms): RoomsGeometry =>
  ({ inside: inside && unpackPart(inside), outside: outside && unpackPart(outside), glass: glass && unpackPart(glass) })

import type { BufferGeometry, Material } from 'three'
import { wetPiece } from '../environment/rainwater/wetProp'
import { wetten } from '../environment/rainwater/wetten'
import type { PieceId } from '../net/protocol'
import { type Detail, makeFinishes } from './kit/finishes'
import { sculpt } from './sculpt'

const geometries = new Map<string, BufferGeometry>()
const finishes = new Map<string, Material[]>()

function shared<T>(cache: Map<string, T>, key: string, make: () => T): T {
  const known = cache.get(key)
  if (known) return known
  const made = make()
  cache.set(key, made)
  return made
}

export const pieceGeometry = (piece: PieceId, detail: Detail) => shared(geometries, `${piece} ${detail}`, () => sculpt(piece, detail))

interface PieceProps { piece: PieceId; colour: string; detail: Detail }

/** A playing piece about 0.6 units long, standing on its origin with its nose towards +z. */
export function Piece({ piece, colour, detail }: PieceProps) {
  const geometry = pieceGeometry(piece, detail)
  const material = shared(finishes, `${colour} ${detail}`, () => makeFinishes(colour, detail).map((finish) => wetten(finish, wetPiece)))
  // Shared between pieces for the life of the page, so never disposed with one of them.
  return <mesh geometry={geometry} material={material} castShadow receiveShadow dispose={null} />
}

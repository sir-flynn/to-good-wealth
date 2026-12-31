import type { PieceId } from '../net/protocol'
import type { Detail } from './kit/finishes'
import { pieceGeometry } from './Piece'

/** A piece as bare corners and faces, copied so that they can be handed to a worker. Nothing is sculpted for it that the board has drawn already. */
export function shapeOf(piece: PieceId, detail: Detail) {
  const { index, attributes: { position } } = pieceGeometry(piece, detail)
  return {
    corners: new Float32Array(position.array),
    faces: index ? new Uint32Array(index.array) : Uint32Array.from({ length: position.count }, (_, i) => i),
  }
}

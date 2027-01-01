import { useMemo } from 'react'
import type { GameState, Mine, Player } from '../../../net/protocol'
import { type Piece, piecesOf } from './homes'
import { readIn, unreadOf, useRead } from './read'

/** What there is to say as this player's turn begins, without the news that they have read. */
export function useFresh(state: GameState, me: Player, mine: Mine | null): Piece[] {
  const read = useRead((all) => readIn(all, state, me))
  return useMemo(() => unreadOf(state, piecesOf(state, me, mine), read), [state, me, mine, read])
}

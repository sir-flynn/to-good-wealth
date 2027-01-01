import { useEffect } from 'react'
import type { GameState, Mine, Player } from '../../net/protocol'
import { useVerdictNews } from '../court/useVerdictNews'
import { openedByOthers } from '../logic/landmarkNews'
import { takenFrom } from '../logic/quarters'
import { type Piece, piecesOf } from '../logic/slips/homes'
import { forgetNews, newsKey } from '../logic/slips/read'
import { useRowNews } from '../rows/useRowNews'
import { useWorldNews } from '../world/useWorldNews'
import { useOnceEach, useOncePerGame } from './useOncePerGame'

/** What there is to say as a turn begins. The slips say the same without remembering it, so this is what keeps what is told once from being told again. */
export function useTell(state: GameState, me: Player, mine: Mine | null): Piece[] {
  const pieces = piecesOf(state, me, mine)
  const says = (name: Piece['name']) => pieces.some((piece) => piece.name === name)
  useVerdictNews(state, me)
  useWorldNews(state, me)
  useRowNews(state, me)
  useOnceEach('tgw-empire', [...takenFrom(state, me.id), ...openedByOthers(state, me.id)].map(({ seq }) => `${seq}`), state)
  useOncePerGame('tgw-honour-hint', says('near'), state)
  useOncePerGame('tgw-loan-hint', says('loans'), state)
  useOncePerGame('tgw-market-hint', says('market'), state)
  const told = pieces.map(newsKey).join()
  useEffect(() => { if (state.phase === 'roll' && state.turnId === me.id) forgetNews(state, me, pieces) }, [told, state.turnNo])
  return pieces
}

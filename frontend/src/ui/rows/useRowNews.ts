import type { GameState, Player, Row } from '../../net/protocol'
import { useOncePerGame } from '../turn/useOncePerGame'

/** What is in the papers about a contract abroad, on a player's first roll after the headline and again after the news. Nobody is told of a contract
 * that nothing came of. */
export function useRowNews(state: GameState, me: Player): Row | null {
  const { row, phase, turnId } = state
  const told = row?.phase === 'papers' || row?.phase === 'over' && row.came !== undefined
  const fresh = useOncePerGame(`tgw-row-${row?.id}-${row?.phase}`, Boolean(told) && phase === 'roll' && turnId === me.id, state)
  return fresh && row ? row : null
}

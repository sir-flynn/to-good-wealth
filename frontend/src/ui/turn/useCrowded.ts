import type { GameState, Player } from '../../net/protocol'
import { isCrowded } from '../logic/decisions'
import { useWorldNews } from '../world/useWorldNews'

/** Whether a roll comes with enough to read or settle to need the room that a laptop otherwise gives to the money. */
export function useCrowded(state: GameState, me: Player): boolean {
  const news = useWorldNews(state, me)
  return isCrowded(state, me) || Boolean(news)
}

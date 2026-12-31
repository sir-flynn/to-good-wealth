import { useGame } from '../../net/store'
import type { GameState, Player } from '../../net/protocol'
import { isCrowded } from '../logic/decisions'
import { useVerdictNews } from '../court/useVerdictNews'
import { useWorldNews } from '../world/useWorldNews'

/** Whether a roll comes with enough to read or settle to need the room that a laptop otherwise gives to the money. */
export function useCrowded(state: GameState, me: Player): boolean {
  const news = useWorldNews(state, me)
  const verdict = useVerdictNews(state, me).length > 0
  const asking = useGame(({ mine }) => Boolean(mine?.hidden?.asking || mine?.honours?.letter))
  return asking || isCrowded(state, me) || verdict || Boolean(news)
}

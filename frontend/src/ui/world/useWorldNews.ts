import type { GameState, Player, World } from '../../net/protocol'
import { useOncePerGame } from '../turn/useOncePerGame'

/** What is in the papers about the event that touches everybody, on the first roll after its headline, its arrival and its end. */
export function useWorldNews(state: GameState, me: Player): World | null {
  const { world, phase, turnId } = state
  const fresh = useOncePerGame(`tgw-world-${world?.phase}`, Boolean(world) && phase === 'roll' && turnId === me.id, state)
  return fresh && world ? world : null
}

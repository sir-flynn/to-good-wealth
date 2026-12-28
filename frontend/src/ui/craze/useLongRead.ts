import type { GameState, Player } from '../../net/protocol'
import { isLongRead } from '../logic/craze'
import { useLegacyNews } from './useLegacyNews'

/** Whether the panel needs more room than usual. News of the gift is short, and what goes with it is on the board. */
export function useLongRead(state: GameState, me: Player, moving: boolean): boolean {
  const { legacy } = useLegacyNews(state, me)
  return isLongRead(state, moving) && !legacy
}

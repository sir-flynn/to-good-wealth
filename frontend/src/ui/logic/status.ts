import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { fameStatus } from './craze'
import { missing } from './passed'

/** One short line on what a player is up to. */
export function playerStatus(player: Player, state: GameState, myId: string): string {
  if (!player.bot && !player.connected) return player.asleep ? 'Gone to bed' : 'Disconnected'
  if (player.still) return 'Gone quiet'
  if (player.id === state.turnId) return player.id === myId ? 'Your turn' : 'Their turn'
  if (player.skipTurns > 0) return missing(player.skipTurns, player.skipWhy)
  const famous = fameStatus(player)
  if (famous) return famous
  if (hasDream(player) && player.fame) return `Reputation ${player.fame.reputation}`
  return player.ring === 'outer' ? 'The Good Life' : 'The Grind'
}

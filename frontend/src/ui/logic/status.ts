import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { fameStatus } from './craze'
import { missing } from './passed'
import { scoreOf } from './standings'
import { plural } from './words'

/** One short line on what a player is up to. */
export function playerStatus(player: Player, state: GameState, myId: string): string {
  if (!player.bot && !player.connected) return 'Disconnected'
  if (player.id === state.turnId) return player.id === myId ? 'Your turn' : 'Their turn'
  if (player.skipTurns > 0) return missing(player.skipTurns, player.skipWhy)
  const famous = fameStatus(player)
  if (famous) return famous
  const score = scoreOf(state, player.id)
  if (score) return plural(score.total, 'point')
  if (hasDream(player) && player.fame) return `Reputation ${player.fame.reputation}`
  return player.ring === 'outer' ? 'The Good Life' : 'The Grind'
}

import type { GameState, Player } from '../../net/protocol'
import { plural } from './words'

/** One short line on what a player is up to. */
export function playerStatus(player: Player, state: GameState, myId: string): string {
  if (!player.bot && !player.connected) return 'Disconnected'
  if (player.id === state.turnId) return player.id === myId ? 'Your turn' : 'Taking a turn'
  if (player.skipTurns > 0) return `Misses ${plural(player.skipTurns, 'turn')}`
  if (player.fame) return `Reputation ${player.fame.reputation}`
  return player.ring === 'outer' ? 'The Good Life' : 'The Grind'
}

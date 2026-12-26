import type { GameState, Player } from '../../net/protocol'
import { cashProgress, dreamOf, grindProgress, stampProgress } from './progress'

/** 0 to 1 within The Grind, 1 to 2 in The Good Life, 3 for the winner. */
function score(state: GameState, player: Player): number {
  if (player.id === state.winnerId) return 3
  if (player.ring === 'inner') return grindProgress(player)
  const dream = dreamOf(state, player)
  return 1 + (dream ? (cashProgress(player, dream) + stampProgress(player, dream)) / 2 : 0)
}

export const standings = (state: GameState): Player[] =>
  [...state.players].sort((a, b) => score(state, b) - score(state, a) || b.cash - a.cash)

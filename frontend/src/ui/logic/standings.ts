import type { GameState, Player, Score } from '../../net/protocol'
import { cashProgress, dreamOf, grindProgress, stampProgress } from './progress'

/** 0 to 1 within The Grind, 1 to 2 in The Good Life, 3 for the winner. */
function score(state: GameState, player: Player): number {
  if (player.id === state.winnerId) return 3
  if (player.ring === 'inner') return grindProgress(player)
  const dream = dreamOf(state, player)
  return 1 + (dream ? (cashProgress(player, dream) + stampProgress(player, dream)) / 2 : 0)
}

const rank = (state: GameState, player: Player) => {
  const at = (state.scores ?? []).findIndex(({ playerId }) => playerId === player.id)
  return at < 0 ? (state.scores?.length ?? 0) : at
}

export const scoreOf = (state: GameState, id: string): Score | undefined => state.scores?.find(({ playerId }) => playerId === id)

/** The order everybody stands in: by points once the end is in sight, and by how far they have come before that. */
export const standings = (state: GameState): Player[] =>
  [...state.players].sort((a, b) => rank(state, a) - rank(state, b) || score(state, b) - score(state, a) || b.cash - a.cash)

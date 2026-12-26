import { useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { useMoving } from './useMoving'

/** Money and belongings as they were, but still up to date on who is here. */
function withheld(now: GameState, before: GameState): GameState {
  const earlier = new Map(before.players.map((player) => [player.id, player]))
  const players = now.players.map((player): Player => {
    const was = earlier.get(player.id)
    return was ? { ...was, connected: player.connected, name: player.name } : player
  })
  return { ...now, players, log: before.log }
}

/** The game as far as the board has shown it: what a roll led to is kept back until the piece has arrived. */
export function useShown(state: GameState): { shown: GameState; moving: boolean } {
  const moving = useMoving(state.lastRoll)
  const [settled, setSettled] = useState(state)
  if (moving) return { shown: withheld(state, settled), moving }
  if (settled !== state) setSettled(state)
  return { shown: state, moving }
}

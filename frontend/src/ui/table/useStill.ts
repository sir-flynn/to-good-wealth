import { useState } from 'react'
import type { GameState } from '../../net/protocol'

/** The game for place cards, things and the flag, which stand still while a piece moves, as points, prices or a flag would give away what the dice did. Money is held back already, by `useShown`. */
export function useStill(state: GameState, moving: boolean): GameState {
  const [settled, setSettled] = useState(state)
  if (!moving && settled !== state) setSettled(state)
  if (!moving) return state
  return asSettled(state, settled)
}

/** What the dice did is told by these besides the money. */
export function asSettled(state: GameState, { scores, race, companies, closing, turnId }: GameState): GameState {
  return { ...state, scores, race, companies, closing, turnId }
}

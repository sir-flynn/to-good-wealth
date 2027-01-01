import { useEffect, useRef } from 'react'
import type { GameState } from '../../net/protocol'

/** The game for place cards, things and the flag, which stand still while a piece moves, as points, prices or a flag would give away what the dice did. Money is held back already, by `useShown`. */
export function useStill(state: GameState, moving: boolean): GameState {
  const settled = useRef(state)
  useEffect(() => { if (!moving) settled.current = state }, [state, moving])
  return moving ? asSettled(state, settled.current) : state
}

/** What the dice did is told by these besides the money. */
export function asSettled(state: GameState, { scores, race, companies, closing, turnId }: GameState): GameState {
  return { ...state, scores, race, companies, closing, turnId }
}

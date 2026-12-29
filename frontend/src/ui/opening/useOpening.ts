import { useContext } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Opening } from './Opening'

/** How the game begins, for as long as it is news. A move that a player has already begun comes before it. */
export function useOpening({ phase, turnId, turnNo, players, waiting }: GameState, me: Player) {
  const opening = useContext(Opening)
  const begun = phase === 'card' ? waiting.includes(me.id) : phase === 'choose' && turnId === me.id
  return opening && !opening.read && turnNo <= players.length && !begun ? opening : null
}

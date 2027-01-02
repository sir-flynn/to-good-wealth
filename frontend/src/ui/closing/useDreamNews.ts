import { useContext } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { boughtFromAfar, dreamJustWon, onMyNewDream } from '../logic/closing'
import type { ActionSender } from '../turn/useAction'
import { SeenDreams } from './SeenDreams'

/** The dream this player has yet to be told about. It waits for them, since a bot's card is gone in a moment. */
export function useNewDream(state: GameState, me: Player): Player | undefined {
  const [seen] = useContext(SeenDreams)
  return onMyNewDream(state, me) || boughtFromAfar(state, me, seen) ? me : dreamJustWon(state, me, seen)
}

export function useDreamNews(state: GameState, me: Player, act: ActionSender['act']) {
  const [seen, setSeen] = useContext(SeenDreams)
  const buyer = useNewDream(state, me)
  const carryOn = () => {
    if (onMyNewDream(state, me)) act({ type: 'done' })
    else if (buyer) setSeen([...seen, buyer.id])
  }
  return { buyer, carryOn }
}

import { useContext } from 'react'
import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { passedNews } from '../logic/passed'
import { InReel } from './InReel'

/** Why somebody's turn has just gone by without them. Before this player's own roll on the table it is among what lies by the dice. */
export function PassedNote({ state, myId }: { state: GameState; myId: string }) {
  const inReel = useContext(InReel) !== null
  if (!inReel && state.phase === 'roll' && state.turnId === myId) return null
  return passedNews(state, myId).map((news) => <p key={news} className={text.note}>{news}</p>)
}

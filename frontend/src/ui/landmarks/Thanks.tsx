import type { Card, GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { thanksWords } from '../logic/landmarks'

/** What a landmark that the table has finished saves whoever has this card. */
export function Thanks({ card, state }: { card: Card; state: GameState }) {
  const thanks = thanksWords(state, card)
  return thanks && <p className={text.note}>{thanks}</p>
}

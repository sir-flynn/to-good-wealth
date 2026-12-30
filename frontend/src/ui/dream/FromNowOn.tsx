import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { dreamOf } from '../logic/progress'

/** On the day somebody buys their dream, what it will do for them. */
export function FromNowOn({ state, me }: { state: GameState; me: Player }) {
  const brings = dreamOf(state, me)?.brings
  return brings ? <p className={text.body}><span className={text.note}>From now on: </span>{brings}</p> : null
}

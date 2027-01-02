import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { rollsLeft } from '../logic/closing'
import { dreamReady } from '../logic/dreamRoute'
import { dreamOf } from '../logic/progress'

/** Read out once a player has the money and the stamps. What to do about it is on the picture of the dream, and by the dice. */
export function DreamReady({ state, me }: { state: GameState; me: Player }) {
  const dream = dreamReady(state, me) && rollsLeft(state, me) > 0 && dreamOf(state, me)
  return <p role="status" className={text.hidden}>{dream && `You have the money and the stamps for ${dream.name}.`}</p>
}

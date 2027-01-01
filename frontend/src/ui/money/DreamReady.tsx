import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { onOwnDream } from '../logic/cardMoves'
import { rollsLeft } from '../logic/closing'
import { dreamAhead, dreamReady } from '../logic/dreamRoute'
import { dreamOf } from '../logic/progress'
import styles from './DreamReady.module.css'

/** From the moment a player has the money and the stamps until they buy: what to do now, and how far there is to go. */
export function DreamReady({ state, me, slip }: { state: GameState; me: Player; /** A slip by the dice has the words, so that they are only read out here. */ slip: boolean }) {
  const dream = dreamReady(state, me) && rollsLeft(state, me) > 0 && dreamOf(state, me)
  const buying = state.phase === 'card' && state.turnId === me.id && onOwnDream(state, me) // its card says the rest
  return (
    <>
      <p role="status" className={text.hidden}>{dream && `You have the money and the stamps for ${dream.name}.`}</p>
      {dream && !buying && !slip && (
        <p className={styles.ready}>
          <strong>{me.reserved ? `You can buy ${dream.name}` : `Reach ${dream.name} to buy it`}</strong>
          <span>{me.reserved ? `At the start of your turn, wherever you are. It is ${dreamAhead(state, me)}.` : `${dreamAhead(state, me)}. You cannot roll past it.`}</span>
        </p>
      )}
    </>
  )
}

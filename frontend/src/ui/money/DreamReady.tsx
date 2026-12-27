import { audio } from '../../audio'
import type { GameState, Player } from '../../net/protocol'
import { useBoard, view } from '../../scene/store'
import text from '../common/text.module.css'
import { onOwnDream } from '../logic/cardMoves'
import { dreamAhead, dreamReady } from '../logic/dreamRoute'
import { dreamOf } from '../logic/progress'
import styles from './DreamReady.module.css'

/** From the moment a player has the money and the stamps until they buy: what to do now, and how far there is to go. */
export function DreamReady({ state, me }: { state: GameState; me: Player }) {
  const looking = useBoard((board) => board.viewing?.dreamId === me.dreamId)
  const dream = dreamReady(state, me) && dreamOf(state, me)
  const buying = state.phase === 'card' && state.turnId === me.id && onOwnDream(state, me) // its card says the rest
  return (
    <>
      <p role="status" className={text.hidden}>{dream && `You have the money and the stamps for ${dream.name}.`}</p>
      {dream && !buying && (
        <button
          type="button"
          className={styles.ready}
          aria-pressed={looking}
          onClick={() => {
            audio.play('ui-click')
            view(looking ? null : dream.id)
          }}
        >
          <strong>You can buy {dream.name}.</strong>
          <span>{dreamAhead(state, me)}. You cannot roll past it.</span>
        </button>
      )}
    </>
  )
}

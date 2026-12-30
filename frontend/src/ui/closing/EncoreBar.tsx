import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { encoreWords, mayStop } from '../logic/encore'
import styles from '../pause/PauseQuestion.module.css'
import type { ActionSender } from '../turn/useAction'

/** While the table plays on after the end: that the result is safe, a postcard now and then, and the ways back in and out. */
export function EncoreBar({ state, me, act, busy }: ActionSender & { state: GameState; me: Player }) {
  if (!state.encore) return null
  const stop = mayStop(state, me)
  return (
    <div className={styles.question} role="group" aria-label="Life goes on">
      <p className={text.note}>{encoreWords(state, me)}</p>
      {(me.resting || stop) && (
        <div className={styles.answers}>
          {me.resting && <Button cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'carryOn', option: 0 })}>Join in</Button>}
          {stop && <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'stopHere' })}>Stop here</Button>}
        </div>
      )}
    </div>
  )
}

import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { answersSoFar, callWords, isAskedForTime, namesOf } from '../logic/calling'
import styles from '../pause/PauseQuestion.module.css'
import type { ActionSender } from '../turn/useAction'

/** Somebody has asked to call time, and this player may answer whoever's turn it is. The game goes on meanwhile. */
export function CallVote({ state, me, act, busy }: ActionSender & { state: GameState; me: Player }) {
  if (!state.call) return null
  if (!isAskedForTime(state, me.id)) {
    return <div className={styles.question} role="group" aria-label="Calling time"><p className={text.note}>Shall we finish early? Waiting for {namesOf(state, state.call.waiting)}. {answersSoFar(state)} Play on meanwhile.</p></div>
  }
  return (
    <div className={styles.question} role="group" aria-label="Calling time">
      <p className={text.note}>{callWords(state)} {answersSoFar(state)}</p>
      <div className={styles.answers}>
        <Button cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'vote', option: 0 })}>Finish early</Button>
        <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'vote', option: 1 })}>Play on</Button>
      </div>
    </div>
  )
}

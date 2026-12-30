import type { GameState, Pause } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { askedWords, isAskedToPause, stillToAgree } from '../logic/pause'
import styles from './PauseQuestion.module.css'

/** Above the move, which goes on until everybody has agreed, and outside what scrolls, so that nobody misses it. */
export function PauseQuestion({ state, pause, myId }: { state: GameState; pause: Pause; myId: string }) {
  const send = useGame((game) => game.send)
  const asked = isAskedToPause(state, myId)
  return (
    <div className={styles.question} role="group" aria-label="A pause">
      <p className={text.note}>{asked ? askedWords(state, pause) : `Waiting for ${stillToAgree(state, pause)} to agree to a pause.`}</p>
      <div className={styles.answers}>
        {asked && <Button cue="ui-confirm" onClick={() => send({ type: 'agreePause' })}>Pause</Button>}
        <Button cue="ui-cancel" onClick={() => send({ type: 'resume' })}>{asked ? 'Play on' : 'Play on after all'}</Button>
      </div>
    </div>
  )
}

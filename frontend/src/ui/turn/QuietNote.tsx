import { Button } from '../common/Button'
import text from '../common/text.module.css'
import styles from '../pause/PauseQuestion.module.css'

/** For somebody who is played for because they sat still. Any press at all will do (see useHere), and the button is there to say so. */
export function QuietNote() {
  return (
    <div className={styles.question} role="group" aria-label="Playing for you">
      <p className={text.note} role="status">You went quiet, so we are playing for you.</p>
      <div className={styles.answers}><Button cue="ui-confirm" onClick={() => {}}>I am here</Button></div>
    </div>
  )
}

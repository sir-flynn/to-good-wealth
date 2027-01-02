import { Button } from '../common/Button'
import styles from './QuietNote.module.css'

/** For somebody who is played for because they sat still. Any press at all will do (see useHere), and the button is there to say so. */
export function QuietNote() {
  return (
    <div className={styles.note} data-on="paper" role="group" aria-label="Playing for you">
      <p role="status">You went quiet, so we are playing for you.</p>
      <Button cue="ui-confirm">I am here</Button>
    </div>
  )
}

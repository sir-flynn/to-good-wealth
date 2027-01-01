import { apart } from '../net/apart'
import { Button } from '../ui/common/Button'
import styles from './RemoveQuestion.module.css'

interface Props { name: string; onKeep: () => void; onRemove: () => void }

/** Asked before somebody is taken from the table, on a line of its own, so that the answer is not where the first press landed. */
export const RemoveQuestion = ({ name, onKeep, onRemove }: Props) => (
  <div className={styles.question} role="group" aria-label={`Remove ${apart(name)}?`}>
    <p>Remove <bdi>{name}</bdi> from this game?</p>
    <Button autoFocus onClick={onKeep}>Keep them</Button>
    <Button cue="ui-cancel" onClick={onRemove}>Remove</Button>
  </div>
)

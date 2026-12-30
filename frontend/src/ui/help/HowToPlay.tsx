import { Dialog } from '../common/Dialog'
import { Icon } from '../common/Icon'
import { ForReal } from '../sleeping/ForReal'
import { FOR_REAL } from '../sleeping/words'
import { GOALS, REAL_PLACES, SPACES, TOPICS } from './content'
import { Fold } from './Fold'
import styles from './HowToPlay.module.css'

/** How to win in three lines, then everything else for whoever wants it. */
export function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="How to play" onClose={onClose}>
      <ol className={styles.goals}>
        {GOALS.map(({ title, text }) => <li key={title}><strong>{title}</strong> {text}</li>)}
      </ol>
      <div className={styles.folds}>
        {TOPICS.map(({ title, text }) => <Fold key={title} title={title}><p>{text}</p></Fold>)}
        <Fold title={FOR_REAL}><ForReal /></Fold>
        <Fold title="Spaces on the board">
          <ul>
            {SPACES.map(({ icon, text }) => (
              <li key={icon} className={styles.space}>
                <Icon name={icon} size={28} />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </Fold>
      </div>
      <p className={styles.places}>{REAL_PLACES}</p>
    </Dialog>
  )
}

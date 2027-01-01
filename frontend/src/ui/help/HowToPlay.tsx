import { Icon } from '../common/Icon'
import { ForReal } from '../sleeping/ForReal'
import { FOR_REAL } from '../sleeping/words'
import type { Dream } from '../../net/protocol'
import { useGame } from '../../net/store'
import { DREAM_FIGURES } from './dreams'
import { GOALS, REAL_PLACES, SPACES, TOPICS } from './content'
import { Fold } from './Fold'
import styles from './HowToPlay.module.css'
import { Opened } from '../table/Opened'

const NONE: Dream[] = []
const SHARES = 'A share is of the best payday you have had. Paydays are counted from the day you buy it.'

/** How to win in three lines, then everything else for whoever wants it. */
export function HowToPlay({ onClose }: { onClose: () => void }) {
  const dreams = useGame((game) => game.state?.dreams) ?? NONE
  return (
    <Opened title="How to play" onClose={onClose}>
      <div className={styles.help}>
        <ol className={styles.goals}>
          {GOALS.map(({ title, text }) => <li key={title}><strong>{title}</strong> {text}</li>)}
        </ol>
        <p className={styles.places}>{REAL_PLACES}</p>
        <div className={styles.folds}>
          {TOPICS.map(({ title, text }) => <Fold key={title} title={title}><p>{text}</p></Fold>)}
          {dreams.length > 0 && (
            <Fold title="What each dream brings">
              <p>{SHARES}</p>
              <ul>{dreams.map(({ id, name }) => <li key={id}><strong>{name}.</strong> {DREAM_FIGURES[id]}</li>)}</ul>
            </Fold>
          )}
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
      </div>
    </Opened>
  )
}

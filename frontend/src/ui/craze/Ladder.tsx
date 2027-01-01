import type { CrazeCard, CrazeMinutes } from '../../net/protocol'
import styles from './Ladder.module.css'

interface Props { ladder: CrazeCard['ladder']; minutes: CrazeMinutes }

/** Every length of fame there is, with the present one lit. */
export function Ladder({ ladder, minutes }: Props) {
  return (
    <ol className={styles.ladder} aria-label="How long it can last">
      {ladder.map((rung) => <li key={rung.minutes} aria-current={rung.minutes === minutes ? 'step' : undefined}>{rung.name}</li>)}
    </ol>
  )
}

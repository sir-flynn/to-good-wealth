import text from '../common/text.module.css'
import type { Step } from '../logic/race'
import styles from './RaceDialog.module.css'

/** What would bring somebody more points, whatever is nearest first. */
export const NextPoints = ({ steps }: { steps: Step[] }) => (
  <ul className={styles.steps}>
    {steps.map(({ id, points, words }) => <li key={id}><span className={`${text.figure} ${styles.figure}`}>{points}</span><span>{words}</span></li>)}
  </ul>
)

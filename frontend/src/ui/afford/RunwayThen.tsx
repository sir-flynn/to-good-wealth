import { Explain } from '../common/Explain'
import { runningOut, runwayThen, type Runway } from '../logic/runway'
import styles from './RunwayThen.module.css'

/** What a loan would take every month, and how long the savings would stand it, on a line of its own. */
export const RunwayThen = ({ runway }: { runway: Runway }) => (
  <span className={styles.line}><strong className={styles.loss}>{runwayThen(runway)}</strong><Explain about="running out of savings">{runningOut(runway)}</Explain></span>
)

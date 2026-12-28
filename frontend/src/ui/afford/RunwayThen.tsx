import { Explain } from '../common/Explain'
import { RUNNING_OUT, runwayThen, type Runway } from '../logic/runway'
import styles from './RunwayThen.module.css'

/** What a loan would take every month, and how long the savings would stand it. */
export const RunwayThen = ({ runway }: { runway: Runway }) => (
  <><strong className={styles.loss}>{runwayThen(runway)}</strong><Explain about="running out of savings">{RUNNING_OUT}</Explain> </>
)

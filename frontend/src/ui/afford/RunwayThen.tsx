import { Explain } from '../common/Explain'
import { runningOut, runwayThen, type Runway } from '../logic/runway'
import styles from './RunwayThen.module.css'

/** What a loan would take every month, and how long the savings would stand it, on a line of its own. */
export const RunwayThen = ({ runway }: { runway: Runway }) => (
  <span className={styles.line}><strong className={styles.loss}>{runwayThen(runway)}</strong><Explain about="running out of savings">{runningOut(runway)}</Explain></span>
)

/** For a deal: that the next payday could not be met or would be the last, and no more. What each month would come to is for the player to work out. */
export const ShortPayday = ({ runway }: { runway: Runway }) => (
  <span className={styles.line}><strong className={styles.loss}>{runway.paydays ? 'Your next payday would bring a fresh start.' : 'You could not pay for your next payday.'}</strong><Explain about="a payday you cannot pay for">{runningOut(runway)}</Explain></span>
)

import type { Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { RUNNING_OUT, runwayNow, runwayOf } from '../logic/runway'
import styles from './Runway.module.css'

/** For somebody losing money every month: how much, and how long their savings last. */
export function Runway({ me }: { me: Player }) {
  const runway = runwayOf(me)
  return runway && <p className={styles.runway}>{runwayNow(runway)}<Explain about="running out of savings">{RUNNING_OUT}</Explain></p>
}

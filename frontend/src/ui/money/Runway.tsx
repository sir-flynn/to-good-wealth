import type { GameState, Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { isDeciding } from '../logic/cardMoves'
import { runningOut, runwayNow, runwayOf } from '../logic/runway'
import styles from './Runway.module.css'

/** For somebody losing money every month: how much, and how long their savings last. */
export function Runway({ state, me }: { state: GameState; me: Player }) {
  const runway = runwayOf(me)
  return runway && <p className={styles.runway}>{runwayNow(runway, isDeciding(state, me))}<Explain about="running out of savings">{runningOut(runway)}</Explain></p>
}

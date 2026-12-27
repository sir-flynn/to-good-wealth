import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { raceOf } from '../logic/progress'
import styles from './RaceBars.module.css'

/** How far along everybody is, small enough for a phone: a thin bar each, in their own colour. */
export function RaceBars({ state }: { state: GameState }) {
  return (
    <>
      <span className={styles.bars} aria-hidden="true">
        {state.players.map((player) => (
          <span key={player.id} className={styles.track}>
            <span className={styles.fill} style={{ width: `${raceOf(state, player).value * 100}%`, background: player.colour }} />
          </span>
        ))}
      </span>
      <span className={text.hidden}>{state.players.length} players</span>
    </>
  )
}

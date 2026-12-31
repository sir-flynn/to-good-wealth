import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { CourseBar } from '../race/CourseBar'
import styles from './RaceBars.module.css'

/** How far everybody has come towards the flag, small enough for a phone: a thin bar each, in their own colour. */
export function RaceBars({ state }: { state: GameState }) {
  return (
    <>
      {Boolean(state.scores?.length) && (
        <span className={styles.bars} aria-hidden="true">
          {state.players.map((player) => <CourseBar key={player.id} state={state} player={player} />)}
        </span>
      )}
      <span className={text.hidden}>{state.players.length} players</span>
    </>
  )
}

import type { GameState, Player } from '../../net/protocol'
import { besideWords, runnerWords } from '../logic/quarters'
import { Swatch } from '../players/Swatch'
import styles from './QuarterList.module.css'

/** All four, each with who runs it, what their things there pay and where this player stands beside that. */
export function QuarterList({ state, me }: { state: GameState; me: Player }) {
  return (
    <ul className={styles.quarters}>
      {state.quarters?.map((quarter) => {
        const runner = state.players.find(({ id }) => id === quarter.runnerId)
        return (
          <li key={quarter.id} className={quarter.runnerId === me.id ? styles.mine : undefined}>
            <strong>{quarter.name}</strong>
            <span className={styles.mark}>{runner && <Swatch colour={runner.colour} />}</span>
            <span className={styles.words}>{runnerWords(state, quarter, me.id)} {besideWords(state, quarter, me)}</span>
          </li>
        )
      })}
    </ul>
  )
}

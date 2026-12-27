import type { GameState } from '../../net/protocol'
import { listOf } from '../logic/words'
import { Swatch } from '../players/Swatch'
import { useCountdown } from './useCountdown'
import styles from './Waiting.module.css'

/** Who is holding things up, and how long they have left. */
export function Waiting({ state, myId }: { state: GameState; myId: string }) {
  const seconds = useCountdown(state.deadline)
  const ids = state.phase === 'card' ? state.waiting : [state.turnId]
  const mine = ids.includes(myId)
  const others = state.players.filter((p) => ids.includes(p.id))

  if (mine) return seconds !== null && <p className={styles.urgent} role="timer">{seconds}s left to decide</p>
  if (others.length === 0) return null
  return (
    <p className={styles.waiting}>
      {others.map(({ id, colour }) => <Swatch key={id} colour={colour} />)}
      <span className={styles.who}>Waiting for {listOf(others.map(({ name }) => name))}</span>
      {seconds !== null && <span className={styles.time} role="timer">{seconds}s</span>}
    </p>
  )
}

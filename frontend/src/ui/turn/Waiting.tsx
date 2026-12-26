import type { GameState } from '../../net/protocol'
import { listOf } from '../logic/words'
import { useCountdown } from './useCountdown'
import styles from './Waiting.module.css'

/** Who is holding things up, and how long they have left. */
export function Waiting({ state, myId }: { state: GameState; myId: string }) {
  const seconds = useCountdown(state.deadline)
  const ids = state.phase === 'card' ? state.waiting : [state.turnId]
  const mine = ids.includes(myId)
  const others = state.players.filter((p) => ids.includes(p.id)).map((p) => p.name)

  const who = !mine && state.phase === 'card' && others.length > 0 && `Waiting for ${listOf(others)}.`
  const time = seconds !== null && (mine ? `${seconds}s left to decide` : `Moves on in ${seconds}s`)
  if (!who && !time) return null

  return (
    <p className={styles.waiting}>
      {who && <span>{who}</span>}
      {time && <span className={mine ? styles.urgent : styles.time} role="timer">{time}</span>}
    </p>
  )
}

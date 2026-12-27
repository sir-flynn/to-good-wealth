import type { GameState } from '../../net/protocol'
import { awayNews, isAway, isPlayedFor } from '../logic/away'
import { listOf } from '../logic/words'
import { Swatch } from '../players/Swatch'
import { LAST_SECONDS, useCountdown } from './useCountdown'
import styles from './Waiting.module.css'

/** Who is holding things up, and how long they have left. */
export function Waiting({ state, myId }: { state: GameState; myId: string }) {
  const ids = state.phase === 'card' ? state.waiting : [state.turnId]
  const mine = ids.includes(myId)
  const others = state.players.filter((p) => ids.includes(p.id))
  const away = others.length === 1 && isAway(others[0]) ? others[0] : null
  const seconds = useCountdown(state.deadline, away ? Infinity : LAST_SECONDS)
  const playedFor = away !== null && isPlayedFor(away, seconds)

  if (mine) return seconds !== null && <p className={styles.urgent} role="timer">{seconds}s left to decide</p>
  if (others.length === 0) return null
  return (
    <p className={styles.waiting}>
      {others.map(({ id, colour }) => <Swatch key={id} colour={colour} />)}
      <span className={styles.who}>{away ? awayNews(away, playedFor) : `Waiting for ${listOf(others.map(({ name }) => name))}`}</span>
      {seconds !== null && !playedFor && <span className={styles.time} role="timer">{seconds}s</span>}
    </p>
  )
}

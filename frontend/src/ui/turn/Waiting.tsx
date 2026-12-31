import type { GameState } from '../../net/protocol'
import { awayNews, decidingNews, isAway, isPlayedFor, quietNews, waitingNews } from '../logic/away'
import { Swatch } from '../players/Swatch'
import { LAST_SECONDS, useCountdown } from './useCountdown'
import { useWaited } from './useWaited'
import styles from './Waiting.module.css'

/** Who is holding things up, and how long they have left. */
export function Waiting({ state, myId }: { state: GameState; myId: string }) {
  const ids = state.phase === 'card' ? state.waiting : [state.turnId]
  const mine = ids.includes(myId)
  const others = state.players.filter((p) => ids.includes(p.id))
  const away = others.length === 1 && isAway(others[0]) ? others[0] : null
  const seconds = useCountdown(state.deadline, away ? Infinity : LAST_SECONDS)
  const waited = useWaited(`${state.turnNo}-${state.phase}-${state.card?.id ?? ''}-${others.map(({ id }) => id).join()}`)
  const playedFor = away !== null && isPlayedFor(away, seconds)

  if (mine) return seconds !== null && <p className={styles.urgent} role="timer">{seconds}s left to decide</p>
  if (others.length === 0) return null
  const news = away ? awayNews(away, playedFor) : others.length === 1 && others[0].still ? quietNews(others[0]) : waited && others.length === 1 ? decidingNews(others[0], waited) : waitingNews(others)
  return (
    <p className={styles.waiting}>
      {others.map(({ id, colour }) => <Swatch key={id} colour={colour} />)}
      <span className={styles.who}>{news}</span>
      {seconds !== null && !playedFor && <span className={styles.time} role="timer">{seconds}s</span>}
    </p>
  )
}

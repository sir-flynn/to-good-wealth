import { useEffect, useState } from 'react'
import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { beforeQuarters, bySeat } from '../logic/finale'
import { sourcesAmong } from '../logic/points'
import { capital } from '../logic/relying'
import { listOf } from '../logic/words'
import { Swatch } from '../players/Swatch'
import styles from './Count.module.css'

interface Props { state: GameState; ms: number; still: boolean }

/** Everybody's points added up together, one part at a time and in the order of the seats, so that nobody knows until the end. Neither the quarters nor what anybody has kept quiet are in it yet. */
export function Count({ state, ms, still }: Props) {
  const scores = state.result ? beforeQuarters(state.result) : []
  const parts = sourcesAmong(scores)
  const [reached, setReached] = useState(0)
  const at = still ? parts.length - 1 : reached
  useEffect(() => {
    if (still || reached >= parts.length - 1) return
    const timer = setTimeout(() => setReached(reached + 1), ms / (parts.length + 1)) // with as long again at the end to take it in
    return () => clearTimeout(timer)
  }, [still, reached, parts.length, ms])

  const most = Math.max(1, ...scores.map(({ total }) => total))
  return (
    <>
      <h1>The count</h1>
      <p className={text.note}>{still ? capital(listOf(parts.map(({ name }) => name.toLowerCase()))) : parts[at]?.name ?? 'Nobody has any points'}</p>
      <ul className={styles.rows}>
        {bySeat(scores, state.players).map((score) => {
          const shown = parts.slice(0, at + 1).map(({ of }) => of(score))
          const colour = state.players.find(({ id }) => id === score.playerId)?.colour
          return (
            <li key={score.playerId}>
              <span className={styles.who}>{colour && <Swatch colour={colour} />}{score.name}</span>
              <span className={`${text.figure} ${styles.total}`}>{shown.reduce((sum, points) => sum + points, 0)}</span>
              <span className={styles.bar} aria-hidden="true">
                {parts.map(({ name }, i) => <i key={name} className={i === at && !still ? styles.newest : ''} style={{ width: `${((shown[i] ?? 0) / most) * 100}%` }} />)}
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

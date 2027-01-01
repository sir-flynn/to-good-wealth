import type { CSSProperties } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { alongTheCourse, flagAt, onTheWayOut } from '../logic/race'
import { scoreOf } from '../logic/standings'
import styles from './CourseBar.module.css'

interface Props {
  state: GameState
  player: Pick<Player, 'id' | 'colour'>
  /** Where one flag stands over the bars of everybody, and what they run is told apart from their name. */
  together?: boolean
}

/** How far one player has come towards the flag, in their own colour. What they could lose again is striped, and how near somebody is to leaving The Grind is only an outline. Whoever shows it says the number beside it. */
export function CourseBar({ state, player, together }: Props) {
  const { sure, loose } = alongTheCourse(state, player.id)
  const { kept = 0, reputation = 0 } = scoreOf(state, player.id) ?? {}
  const run = kept > 0 && reputation > 0 ? kept / (kept + reputation) : 0
  return (
    <span className={`${styles.course} ${together ? styles.together : ''}`} style={{ '--own': player.colour } as CSSProperties} aria-hidden="true">
      <i style={{ width: `${sure * 100}%` }} />
      <i className={styles.loose} style={{ width: `${loose * 100}%` }}>{together && run > 0 && <b style={{ left: `${run * 100}%` }} />}</i>
      <i className={styles.out} style={{ width: `${onTheWayOut(state, player.id) * 100}%` }} />
      {!together && <i className={styles.flag} style={{ left: `${flagAt(state) * 100}%` }} />}
    </span>
  )
}

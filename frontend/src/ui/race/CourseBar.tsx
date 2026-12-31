import type { CSSProperties } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { alongTheCourse, flagAt, onTheWayOut } from '../logic/race'
import styles from './CourseBar.module.css'

/** How far one player has come towards the flag, in their own colour. What they could lose again is striped, and how near somebody is to leaving The Grind is only an outline. Whoever shows it says the number beside it. */
export function CourseBar({ state, player, className = '' }: { state: GameState; player: Pick<Player, 'id' | 'colour'>; className?: string }) {
  const { sure, loose } = alongTheCourse(state, player.id)
  return (
    <span className={`${styles.course} ${className}`} style={{ '--own': player.colour } as CSSProperties} aria-hidden="true">
      <i style={{ width: `${sure * 100}%` }} />
      <i className={styles.loose} style={{ width: `${loose * 100}%` }} />
      <i className={styles.out} style={{ width: `${onTheWayOut(state, player.id) * 100}%` }} />
      <i className={styles.flag} style={{ left: `${flagAt(state) * 100}%` }} />
    </span>
  )
}

import { useRef } from 'react'
import type { GameState, Player } from '../../net/protocol'
import styles from './ActionPanel.module.css'
import { MOVE_PANEL } from './movePanel'
import { MoveParts } from './MoveParts'
import { useKeepPlace } from './useKeepPlace'
import { useMove } from './useMove'

interface Props { state: GameState; me: Player; moving: boolean }

/** Always answers "what do I do now?", whatever the moment. On the table `ui/table/Layout` does, from the same parts. */
export function ActionPanel({ state, me, moving }: Props) {
  const ref = useRef<HTMLElement>(null)
  const move = useMove(state, me, moving)
  const notePlace = useKeepPlace(ref)
  return (
    <section ref={ref} id={MOVE_PANEL} className={styles.panel} tabIndex={-1} onFocus={notePlace} aria-label={state.pause?.on ? 'Paused' : move.needed ? 'Your move' : 'Current move'}>
      <MoveParts move={move} />
    </section>
  )
}

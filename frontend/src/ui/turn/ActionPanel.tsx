import { useRef } from 'react'
import type { GameState, Player } from '../../net/protocol'
import styles from './ActionPanel.module.css'
import { MOVE_PANEL } from './movePanel'
import { MoveParts } from './MoveParts'
import { WithDice } from './RollStage'
import { useKeepPlace } from './useKeepPlace'
import { useMove } from './useMove'

interface Props { state: GameState; me: Player; moving: boolean }

/** The move as the reel shows it, with its dice. In a game `ui/table/Layout` lays it, from the same parts. */
export function ActionPanel({ state, me, moving }: Props) {
  const ref = useRef<HTMLElement>(null)
  const move = useMove(state, me, moving)
  const notePlace = useKeepPlace(ref)
  return (
    <section ref={ref} id={MOVE_PANEL} className={styles.panel} tabIndex={-1} onFocus={notePlace} aria-label={state.pause?.on ? 'Paused' : move.needed ? 'Your move' : 'Current move'}>
      <WithDice value><MoveParts move={move} /></WithDice>
    </section>
  )
}

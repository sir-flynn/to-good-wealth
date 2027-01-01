import { useContext, useEffect } from 'react'
import type { GameState } from '../../net/protocol'
import { useBoard } from '../../scene/store'
import { IconButton } from '../common/IconButton'
import { Opening } from '../opening/Opening'
import { toMove } from '../turn/movePanel'
import styles from './BoardHint.module.css'
import { noteTold } from './tips'
import { useTip } from './useTip'

const EARLY = 5 // rounds

const byHand = () => matchMedia('(pointer: coarse)').matches

export const LOOK_AROUND = { mouse: 'Drag to turn the board. Scroll to zoom.', hand: 'Drag to turn the board. Pinch to zoom.' }

/** How to look around, early in a first game and only until somebody has done it. */
export function BoardHint({ state }: { state: GameState }) {
  const turned = useBoard((board) => board.turned)
  const drawn = useBoard((board) => board.picture === 'drawn')
  const reading = useContext(Opening)?.read === false && state.turnNo <= state.players.length
  const show = useTip('board', drawn && !reading && state.turnNo <= state.players.length * EARLY, state, 'game')
  useEffect(() => { if (turned > 0) noteTold('board', true) }, [turned])
  if (!show) return null
  const close = () => {
    toMove()
    noteTold('board', true)
  }
  return (
    <p className={styles.hint} data-on="paper">
      <span>{byHand() ? LOOK_AROUND.hand : LOOK_AROUND.mouse}</span>
      <IconButton icon="close" label="Close the tip" onClick={close} />
    </p>
  )
}

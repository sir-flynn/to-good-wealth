import type { Player } from '../../net/protocol'
import { useBoard } from '../../scene/store'
import { BoardOutline } from '../table/BoardOutline'
import { publicPlayer } from '../table/public'
import { useWindow } from '../table/useWindow'
import { useLayout } from '../useLayout'
import styles from './NoPicture.module.css'

/** What is wrong is said at the upper left of the sky, by src/Backdrop.tsx, and ends here. */
const WORDS = { right: 450, foot: 152 }
/** The line of small buttons under it. */
const FOOT = 52
/** Smaller than this, nobody could tell one space from the next. */
const LEAST = { width: 200, height: 90 }

/** Where the board would be, when there is no picture of it: the board in lines, with everybody's piece. */
export function NoPicture({ players }: { players: Player[] }) {
  const cover = useBoard((board) => board.cover)
  const beside = useLayout() === 'landscape'
  const { width, height } = useWindow()
  if (!cover) return null
  const at = { top: beside ? cover.top : Math.max(cover.top, WORDS.foot), right: cover.right, bottom: cover.bottom + FOOT, left: beside ? WORDS.right : cover.left }
  if (width - at.left - at.right < LEAST.width || height - at.top - at.bottom < LEAST.height) return null
  return (
    <figure className={styles.board} style={at}>
      <BoardOutline players={players.map(publicPlayer)} />
      <figcaption>The game goes on without the picture.</figcaption>
    </figure>
  )
}

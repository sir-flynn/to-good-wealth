import type { ComponentProps } from 'react'
import styles from './Reel.module.css'
import type { Beat } from './script'
import { Table } from './Table'

/** Keeps the last word off a line of its own, and a last sentence of a few words whole. */
const together = (words: string) => words.replace(/(?<=\. ).{1,14}$|\S+ \S+$/, (end) => end.replaceAll(' ', '\u00a0'))

interface Props extends Omit<ComponentProps<typeof Table>, 'lies' | 'nudge'> { beat: Beat; said: string }

/** One beat as it stands in front of the board: what is said, and what lies on the table. */
export const Scene = ({ beat, said, ...rest }: Props) => (
  <>
    <p className={styles.words} aria-live="polite"><span key={said}>{together(said)}</span></p>
    <Table lies={beat.table} nudge={beat.nudge} {...rest} />
  </>
)

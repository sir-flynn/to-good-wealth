import type { CSSProperties } from 'react'
import type { Stamp } from '../../net/protocol'
import { Mark, markOf, type MarkName } from './Mark'
import styles from './PassportStamp.module.css'

/** Frames in a 100 x 100 box, stretched to fit the stamp. Each kind of place has its own shape, as real ones do. */
const LINES = {
  box: 'M1 1.500H99V98.500H1z',
  oval: 'M50 1.200A48.800 48.800 0 1 1 50 98.800A48.800 48.800 0 1 1 50 1.200z',
  cut: 'M13 1.500H87L99 23V77L87 98.500H13L1 77V23z',
  ticket: 'M1 1.500H99V37A7 13 0 0 0 99 63V98.500H1V63A7 13 0 0 0 1 37z',
  six: 'M13 1.500H87L99 50L87 98.500H13L1 50z',
}
type Frame = keyof typeof LINES

/** A second line within, for the two that have one. */
const INNER: Partial<Record<Frame, string>> = { oval: 'M50 6A44.600 44 0 1 1 50 94A44.600 44 0 1 1 50 6z', box: 'M4.500 7.500H95.500V92.500H4.500z' }

/** Of the whole width there is for one, as no two were cut to the same size. */
const WIDE: Record<Frame, number> = { oval: 100, box: 96, ticket: 94, cut: 86, six: 96 }

const FRAMES: Record<MarkName, Frame> = { plate: 'oval', bell: 'box', glass: 'cut', mask: 'ticket', anchor: 'oval', plane: 'six', bag: 'ticket', arch: 'box', jar: 'cut', clock: 'six', globe: 'oval' }

const Line = ({ frame, inner }: { frame: Frame; inner?: boolean }) => (
  <svg aria-hidden="true" className={styles.frame} viewBox="0 0 100 100" preserveAspectRatio="none">
    <path d={`${LINES[frame]}${(inner && INNER[frame]) || ''}`} vectorEffect="non-scaling-stroke" />
  </svg>
)

export function PassportStamp({ stamp, index, fresh }: { stamp: Stamp; index: number; /** It comes down as it is given. */ fresh?: boolean }) {
  const mark = markOf(stamp)
  const frame = FRAMES[mark] === 'oval' && stamp.name.length > 24 ? 'cut' : FRAMES[mark] // a long name does not fit in the foot of an oval
  return (
    <li className={styles.stamp} data-stamped={fresh || undefined} data-frame={frame} data-ink={index % 3} style={{ '--wide': `${WIDE[frame]}%` } as CSSProperties}>
      <Line frame={frame} inner />
      <Mark name={mark} />
      <span className={styles.name}>{stamp.name}</span>
    </li>
  )
}

const ORDER: Frame[] = ['box', 'oval', 'cut', 'ticket', 'box', 'six']

/** Where the next ones go. How many there are is said beside them. */
export const EmptyFrame = ({ index }: { index: number }) => <li className={styles.empty}><Line frame={ORDER[index % ORDER.length]} /></li>

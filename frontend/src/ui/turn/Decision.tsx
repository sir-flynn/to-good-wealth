import { type ReactNode, useContext, useState } from 'react'
import { Button } from '../common/Button'
import { Mark } from '../table/Slip'
import { Dealt, type DealtCard } from './Dealt'
import styles from './Decision.module.css'
import { InReel } from './InReel'

type Inside = ReactNode | ((close: () => void) => ReactNode)

interface Props extends Pick<DealtCard, 'form' | 'emblem' | 'figures'> {
  title: string
  detail: string
  /** Beside the title. */
  mark?: ReactNode
  /** Names the card that is dealt. */
  sheet: string
  /** What there is to read. Closing the card leaves things as they are. */
  children: Inside
  /** What there is to choose, which stays in view under that. */
  answers?: Inside
}

/** One thing to settle before rolling, as a slip that deals the card of it. Settling it takes the slip away, and the card with it. */
export function Decision({ title, detail, mark, sheet, children, answers, ...card }: Props) {
  const [open, setOpen] = useState(false)
  const inReel = useContext(InReel) !== null
  const close = () => setOpen(false)
  const inside = (part: Inside) => (typeof part === 'function' ? part(close) : part)
  return (
    <li>
      <Button className={styles.decision} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {!inReel && (mark ?? <span className={styles.mark}><Mark /></span>)}
        <span className={styles.told}><span className={styles.title}>{inReel && mark}{title}</span>
        <span className={styles.detail}>{detail}</span></span>
      </Button>
      {open && <Dealt {...card} title={sheet} onClose={close} words={inside(children)} answers={inside(answers)} />}
    </li>
  )
}

import type { ReactNode } from 'react'
import { Button } from '../common/Button'
import styles from './Answers.module.css'

export interface Answer {
  label: string
  /** What it costs or brings, as it stands on the button. */
  price?: string
  /** Out of reach, or not to be had just now. It keeps its place and can be read. */
  shut?: boolean
  cue?: string
  onPress: () => void
}

interface Props {
  answers: Answer[]
  /** Each on a line of its own, its name at the left and its price at the right. Otherwise side by side. */
  stacked?: boolean
  busy: boolean
  /** The single thing there is to do is the one solid button. A choice never has one. */
  only?: boolean
  note?: ReactNode
}

/** The answers to a card, all of one size and none dearer-looking than another. */
export function Answers({ answers, stacked, busy, only, note }: Props) {
  return (
    <>
      {note && <p className={styles.note}>{note}</p>}
      <div className={`${styles.answers} ${stacked ? styles.stacked : ''}`}>
        {answers.map(({ label, price, shut, cue, onPress }) => (
          <Button key={label} primary={only && answers.length === 1} cue={cue} className={styles.answer} disabled={!shut && busy} aria-disabled={shut || undefined} onClick={onPress}>
            <span>{label}</span>{price && <span className={styles.price}><span className={styles.pause}>, </span>{price}</span>}
          </Button>
        ))}
      </div>
    </>
  )
}

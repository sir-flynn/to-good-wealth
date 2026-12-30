import { money } from '../../net/money'
import styles from './AnswerButton.module.css'
import { Button } from './Button'

interface Props { label: string; /** What it pays or costs. */ detail: string; /** How much the player lacks for it, if more than nothing. */ short: number; /** Out of reach for a reason that the detail gives. */ closed?: boolean; busy: boolean; onClick: () => void }

const LONG = 80 // letters, past which a line of detail needs more than its share of the width

/** One of several answers. Out of reach, it keeps its place and says how much is missing. A cost of nothing is never out of reach. */
export function AnswerButton({ label, detail, short, closed, busy, onClick }: Props) {
  const lacking = short > 0
  return (
    <Button className={`${styles.answer} ${detail.length > LONG ? styles.long : ''}`} disabled={!lacking && !closed && busy} aria-disabled={lacking || closed || undefined} onClick={onClick}>
      <span className={styles.label}>{label}<span className={styles.pause}>. </span></span>
      <span className={styles.detail}>{detail}{lacking && <strong>, {money(short)} short</strong>}</span>
    </Button>
  )
}

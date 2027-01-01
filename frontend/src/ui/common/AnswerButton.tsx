import { money } from '../../net/money'
import styles from './AnswerButton.module.css'
import { Button } from './Button'

interface Props {
  label: string
  /** What it pays or costs: first what decides, and after a comma or a full stop the rest. */
  detail: string
  /** How much the player lacks for it, if more than nothing. It keeps its place and says so. Nothing that is free is ever out of reach. */
  short?: number
  /** Out of reach for a reason that the detail gives. */
  closed?: boolean
  busy: boolean
  onClick: () => void
}

const LONG = 52 // letters of detail, past which it needs more than its share of the width

/** One of several answers: its name, and its price with what goes with it. `Choices` has the price at the other side; anywhere else it is a line under the name. */
export function AnswerButton({ label, detail, short = 0, closed, busy, onClick }: Props) {
  const lacking = short > 0
  const long = detail.length > LONG
  const [, price = detail, pause = '. ', rest = ''] = (!long && /^(.*?)(, |\. )(.*)$/s.exec(detail)) || []
  const under = (said: string, words: string) => words && <span><span data-pause>{said}</span>{words}</span>
  return (
    <Button className={styles.answer} data-long={long || undefined} disabled={!lacking && !closed && busy} aria-disabled={lacking || closed || undefined} onClick={onClick}>
      <span>{label}<span className={styles.pause}>. </span></span>
      <span className={styles.price} data-price>
        {long ? <span>{price}</span> : <b>{price}</b>}
        {under(pause, rest)}{under(', ', lacking ? `${money(short)} short` : '')}
      </span>
    </Button>
  )
}

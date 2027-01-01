import type { ReactNode } from 'react'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import type { ActionSender } from '../turn/useAction'
import styles from './Choice.module.css'

const LONG = 52 // letters of price, past which it stands under the name

interface Props {
  label: string
  /** What it pays or costs: first what decides, and after a comma or a full stop the rest. */
  detail: string
  /** How much the player lacks for it, if more than nothing. It keeps its place and says so. Nothing that is free is ever out of reach. */
  short?: number
  busy: boolean
  onClick: () => void
}

/** One answer to a story: its name at the left, and its price at the right with what goes with it below. */
export function Choice({ label, detail, short = 0, busy, onClick }: Props) {
  const lacking = short > 0
  const long = detail.length > LONG
  const [, price = detail, pause = '. ', rest = ''] = (!long && /^(.*?)(, |\. )(.*)$/s.exec(detail)) || []
  const under = (said: string, words: string) => words && <span><span className={styles.pause}>{said}</span>{words}</span>
  return (
    <Button data-long={long || undefined} disabled={!lacking && busy} aria-disabled={lacking || undefined} onClick={onClick}>
      <span>{label}<span className={styles.pause}>. </span></span>
      <span className={styles.price}>
        {long ? <span>{price}</span> : <b>{price}</b>}
        {under(pause, rest)}{under(', ', lacking ? `${money(short)} short` : '')}
      </span>
    </Button>
  )
}

/** Dresses whatever buttons are inside as the answers to a card, for those that bring a row of their own. */
export const Alike = ({ children }: { children: ReactNode }) => <div className={styles.choices}>{children}</div>

/** The answers to a card. `stacked`, each has a line of its own, as wide as the card; otherwise they stand side by side. None looks dearer than another. */
export const Choices = ({ stacked = true, note, children }: { stacked?: boolean; note?: ReactNode; children: ReactNode }) => (
  <div className={`${styles.choices} ${stacked ? styles.stacked : ''}`}><ButtonRow note={note}>{children}</ButtonRow></div>
)

/** The answer that finishes with a card and changes nothing. */
export const LeaveIt = ({ label, act, busy }: ActionSender & { label: string | null }) => <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'done' })}><span>{label}</span></Button>

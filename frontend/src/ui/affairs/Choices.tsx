import type { ReactNode } from 'react'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import type { ActionSender } from '../turn/useAction'
import styles from './Choices.module.css'

/** The answers to a card. `stacked`, each has a line of its own, as wide as the card; otherwise they stand side by side. None looks dearer than another. */
export const Choices = ({ stacked = true, note, children }: { stacked?: boolean; note?: ReactNode; children: ReactNode }) => (
  <div className={`${styles.choices} ${stacked ? styles.stacked : ''}`}><ButtonRow note={note}>{children}</ButtonRow></div>
)

/** The answer that finishes with a card and changes nothing. */
export const LeaveIt = ({ label, act, busy }: ActionSender & { label: string | null }) => <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'done' })}><span>{label}</span></Button>

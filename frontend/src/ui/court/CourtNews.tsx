import { useState } from 'react'
import type { GameState, Player, Suit } from '../../net/protocol'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { nameOf, progressOf, SUBJECT, verdictOf } from '../logic/court'
import { CaseStory } from './CaseStory'
import styles from './Court.module.css'

interface Props { suit: Suit; state: GameState; me: Player }

/** At the start of a turn: what happens next in a case under way. */
export const CaseProgress = ({ suit, state, me }: Props) => (
  <p className={text.quiet}>Your case {suit.fromId === me.id ? 'against' : 'with'} {nameOf(state, suit.fromId === me.id ? suit.toId : suit.fromId)}: {progressOf(suit, state, me)}</p>
)

/** What came of a case since this player's last turn, told on one turn only. The balance sheet keeps it after that. */
export function Verdict({ suit, state, me }: Props) {
  const [open, setOpen] = useState(false)
  const verdict = verdictOf(suit, state, me)
  if (!verdict) return null
  return (
    <div className={styles.news}>
      <p><strong>{verdict.title}</strong>, over {SUBJECT[suit.kind]}.</p>
      <p>{[verdict.money, verdict.name].filter(Boolean).join(' ')}</p>
      <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>{suit.outcome?.facts.length ? 'See how it was decided' : 'Read more'}</Button>
      {open && <Dialog title={verdict.title} onClose={() => setOpen(false)}><div className={styles.case}><CaseStory suit={suit} state={state} me={me} /></div></Dialog>}
    </div>
  )
}

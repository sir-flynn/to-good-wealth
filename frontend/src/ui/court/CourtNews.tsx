import { useState } from 'react'
import type { GameState, Player, Suit } from '../../net/protocol'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { casesOf, nameOf, progressOf, SUBJECT, verdictOf } from '../logic/court'
import { useOncePerGame } from '../turn/useOncePerGame'
import { CaseStory } from './CaseStory'
import styles from './Court.module.css'

interface Props { state: GameState; me: Player }

/** At the start of a turn: what came of a case since this player's last one, and what happens next in one under way. */
export function CourtNews({ state, me }: Props) {
  const cases = casesOf(state, me)
  const open = cases.filter(({ phase, toId }) => phase === 'fighting' || (phase === 'served' && toId !== me.id))
  return (
    <>
      {cases.filter(({ phase }) => phase === 'over').map((suit) => <Ended key={suit.id} suit={suit} state={state} me={me} />)}
      {open.map((suit) => (
        <p key={suit.id} className={text.quiet}>Your case {suit.fromId === me.id ? 'against' : 'with'} {nameOf(state, suit.fromId === me.id ? suit.toId : suit.fromId)}: {progressOf(suit, state, me)}</p>
      ))}
    </>
  )
}

/** Told on one turn only. The balance sheet keeps it after that. */
function Ended({ suit, state, me }: Props & { suit: Suit }) {
  const news = useOncePerGame(`tgw-case-${suit.id}`, true, state)
  const [open, setOpen] = useState(false)
  const verdict = verdictOf(suit, state, me)
  if (!news || !verdict) return null
  return (
    <div className={styles.news}>
      <p><strong>{verdict.title}</strong>, over {SUBJECT[suit.kind]}.</p>
      <p>{[verdict.money, verdict.name].filter(Boolean).join(' ')}</p>
      <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>{suit.outcome?.facts.length ? 'See how it was decided' : 'Read more'}</Button>
      {open && <Dialog title={verdict.title} onClose={() => setOpen(false)}><div className={styles.case}><CaseStory suit={suit} state={state} me={me} /></div></Dialog>}
    </div>
  )
}

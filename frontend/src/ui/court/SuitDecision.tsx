import { nameOf, SUBJECT } from '../logic/court'
import { caseToAnswer } from '../logic/decisions'
import { INSIDE } from '../table/stages/dealt'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { GAVEL } from '../turn/emblems'

/** A case against this player, to answer before rolling. */
export function SuitDecision({ state, me, act, busy }: DecisionProps) {
  const suit = caseToAnswer(state, me)
  if (!suit) return null
  const them = nameOf(state, suit.fromId)
  return (
    <Decision title={`${them} is taking you to court`} detail={`Over ${SUBJECT[suit.kind]}. See what the court will hear, and choose.`} sheet={`${them} against you`} emblem={GAVEL}>
      <INSIDE.Suit suit={suit} state={state} me={me} act={act} busy={busy} />
    </Decision>
  )
}

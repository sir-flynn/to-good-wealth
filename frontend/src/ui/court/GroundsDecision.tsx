import { money } from '../../net/money'
import { nameOf, SUBJECT } from '../logic/court'
import { dueGrounds } from '../logic/decisions'
import { plural } from '../logic/words'
import { INSIDE } from '../table/stages/dealt'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { GAVEL } from '../turn/emblems'

/** Something another player did that this one could take to court. */
export function GroundsDecision({ state, me, act, busy }: DecisionProps) {
  const ground = dueGrounds(me)
  if (!ground) return null
  const { byId, kind, harm, left } = ground
  const them = nameOf(state, byId)
  return (
    <Decision
      title={`Take ${them} to court?`}
      detail={`Over ${SUBJECT[kind]}. It cost you ${money(harm)}. ${left > 1 ? `${plural(left, 'turn')} to decide.` : 'Last chance to decide.'}`}
      sheet={`You and ${them}`}
      emblem={GAVEL}
    >
      {(close) => <INSIDE.Grounds ground={ground} onWait={close} state={state} me={me} act={act} busy={busy} />}
    </Decision>
  )
}

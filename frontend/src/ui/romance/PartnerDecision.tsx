import { plural, withArticle } from '../logic/words'
import { Emblem } from '../table/emblems/Emblem'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { PartnerChoice } from './PartnerChoice'

/** Whoever this player is seeing. */
export function PartnerDecision({ state, me, act, busy }: DecisionProps) {
  const { partner } = me
  if (!partner) return null
  const { name, job, clues } = partner
  return (
    <Decision title={`You are seeing ${name}, ${withArticle(job)}`} detail={`${plural(clues.length, 'thing')} noticed. Marry, part or wait.`} sheet={`You and ${name}`} emblem={<Emblem name="cups" square />}>
      <PartnerChoice state={state} me={me} partner={partner} act={act} busy={busy} />
    </Decision>
  )
}

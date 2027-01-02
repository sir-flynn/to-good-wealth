import { plural, withArticle } from '../logic/words'
import { INSIDE, Picture } from '../table/stages/dealt'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'

/** Whoever this player is seeing. */
export function PartnerDecision({ state, me, act, busy }: DecisionProps) {
  const { partner } = me
  if (!partner) return null
  const { name, job, clues } = partner
  return (
    <Decision title={`You are seeing ${name}, ${withArticle(job)}`} detail={`${plural(clues.length, 'thing')} noticed. Marry, part or wait.`} sheet={`You and ${name}`} emblem={<Picture name="cups" />}>
      <INSIDE.Partner state={state} me={me} partner={partner} act={act} busy={busy} />
    </Decision>
  )
}

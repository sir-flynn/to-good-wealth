import { nameOf } from '../logic/court'
import { giftToAnswer } from '../logic/decisions'
import { giftWords } from '../logic/gifts'
import { INSIDE, Picture } from '../table/stages/dealt'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'

/** Something from another player, to keep or send back. */
export function GiftDecision({ state, me, act, busy }: DecisionProps) {
  const gift = giftToAnswer(me)
  if (!gift) return null
  const title = `A present from ${nameOf(state, gift.fromId)}`
  return (
    <Decision title={title} detail={`${giftWords(gift).what}. It goes back if you roll first.`} sheet={title} emblem={<Picture name="parcel" />}>
      <INSIDE.Gift gift={gift} state={state} me={me} act={act} busy={busy} />
    </Decision>
  )
}

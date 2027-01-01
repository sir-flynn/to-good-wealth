import { nameOf } from '../logic/court'
import { giftToAnswer } from '../logic/decisions'
import { giftWords } from '../logic/gifts'
import { Emblem } from '../table/emblems/Emblem'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { GiftChoice } from './GiftChoice'

/** Something from another player, to keep or send back. */
export function GiftDecision({ state, me, act, busy }: DecisionProps) {
  const gift = giftToAnswer(me)
  if (!gift) return null
  const title = `A present from ${nameOf(state, gift.fromId)}`
  return (
    <Decision title={title} detail={`${giftWords(gift).what}. It goes back if you roll first.`} sheet={title} emblem={<Emblem name="parcel" square />}>
      <GiftChoice gift={gift} state={state} me={me} act={act} busy={busy} />
    </Decision>
  )
}

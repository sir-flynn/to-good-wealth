import { money } from '../../net/money'
import { priceNow } from '../../net/priceNow'
import { FactList } from '../common/FactList'
import { dreamOf } from '../logic/progress'
import { Answers } from '../table/Answers'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'

/** A reserved dream, once the rest of the money and the stamps are there. It can be bought from anywhere on the board. */
export function DreamDecision({ state, me, act, busy }: DecisionProps) {
  const dream = dreamOf(state, me)
  if (!dream) return null
  const { reserved = 0 } = me
  const rest = Math.max(0, priceNow(dream) - reserved)
  return (
    <Decision
      title={`Buy ${dream.name}?`}
      detail={`You have the stamps, and the ${money(rest)} still to pay.`}
      sheet={dream.name}
      emblem={<img src={`/dreams/${dream.id}.webp`} alt="" decoding="async" />}
      figures={<FactList facts={[
        { label: 'Price today', value: money(priceNow(dream)) },
        { label: 'Already put down', value: money(reserved) },
        { label: 'Still to pay', value: money(rest), strong: true },
        { label: 'Leaves you', value: money(me.cash - rest) },
      ]} />}
      answers={(close) => <Answers busy={busy} answers={[
        { label: `Buy it for ${money(rest)}`, cue: 'ui-confirm', onPress: () => act({ type: 'buyDream' }) },
        { label: 'Not yet', cue: 'ui-cancel', onPress: close },
      ]} />}
    >
      <p>It is waiting for you. You do not have to go there to buy it.</p>
    </Decision>
  )
}

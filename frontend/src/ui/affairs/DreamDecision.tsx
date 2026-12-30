import { money } from '../../net/money'
import { priceNow } from '../../net/priceNow'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { dreamOf } from '../logic/progress'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'

/** A reserved dream, once the rest of the money and the stamps are there. It can be bought from anywhere on the board. */
export function DreamDecision({ state, me, act, busy }: DecisionProps) {
  const dream = dreamOf(state, me)
  if (!dream) return null
  const { reserved = 0 } = me
  const rest = Math.max(0, priceNow(dream) - reserved)
  return (
    <Decision title={`Buy ${dream.name}?`} detail={`You have the stamps, and the ${money(rest)} still to pay.`} sheet="Your dream">
      {(close) => (
        <>
          <p className={text.body}>{dream.name} is waiting for you. You do not have to go there to buy it.</p>
          <FactList facts={[
            { label: 'Price today', value: money(priceNow(dream)) },
            { label: 'Already put down', value: money(reserved) },
            { label: 'Still to pay', value: money(rest), strong: true },
            { label: 'Leaves you', value: money(me.cash - rest) },
          ]} />
          <ButtonRow>
            <Button primary cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'buyDream' })}>Buy it for {money(rest)}</Button>
            <Button cue="ui-cancel" onClick={close}>Not yet</Button>
          </ButtonRow>
        </>
      )}
    </Decision>
  )
}

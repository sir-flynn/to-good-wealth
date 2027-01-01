import type { Card, Player } from '../../net/protocol'
import { Choice, Choices } from '../affairs/Choice'
import { Struck } from '../fame/Struck'
import { priceOf } from '../logic/priceOf'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; costs: number[]; me: Player }

/** The answers to a letter or a problem with what each would cost and leave, none of them made to look like the wise one. */
export const PricedAnswers = ({ card: { publicity }, costs, me, act, busy }: Props) => (
  <Choices>
    {publicity?.answers.map((label, option) => (option === publicity.struck
      ? <Struck key={label} label={label} />
      : <Choice key={label} label={label} detail={priceOf(costs[option], me.cash)} short={costs[option] > 0 ? costs[option] - me.cash : 0} busy={busy} onClick={() => act({ type: 'answer', option })} />
    ))}
  </Choices>
)

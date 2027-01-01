import type { Card, Player } from '../../net/protocol'
import { Choices } from '../affairs/Choices'
import { AnswerButton } from '../common/AnswerButton'
import { Button } from '../common/Button'
import { Struck } from '../fame/Struck'
import { priceOf } from '../logic/priceOf'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; me: Player }

/** The answers to the press, or to a letter or a problem with what each would cost and leave. All look alike: which is the wise one is for the player to work out. One that their dream has crossed out keeps its place. */
export const PricedAnswers = ({ card: { publicity }, me, act, busy }: Props) => (
  <Choices>
    {publicity?.answers.map((label, option) => (option === publicity.struck
      ? <Struck key={label} label={label} />
      : publicity.costs
        ? <AnswerButton key={label} label={label} detail={priceOf(publicity.costs[option], me.cash)} short={publicity.costs[option] > 0 ? publicity.costs[option] - me.cash : 0} busy={busy} onClick={() => act({ type: 'answer', option })} />
        : <Button key={label} disabled={busy} onClick={() => act({ type: 'answer', option })}><span>{label}</span></Button>
    ))}
  </Choices>
)

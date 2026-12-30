import { TwoLines } from '../afford/TwoLines'
import { money } from '../../net/money'
import type { Card, Player } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; costs: number[]; me: Player }

/** What it costs and, where they can pay for it, what that leaves them. */
const priceOf = (cost: number, cash: number) => (cost <= 0 ? 'Free' : cost > cash ? money(cost) : `${money(cost)}, leaves you ${money(cash - cost)}`)

/** The answers to a letter or a problem with what each would cost and leave, none of them made to look like the wise one. */
export function PricedAnswers({ card, costs, me, act, busy }: Props) {
  const answers = card.publicity?.answers ?? []
  return (
    <ButtonRow>
      {answers.map((label, option) => {
        const short = costs[option] > 0 ? costs[option] - me.cash : 0 // free stays free, whatever is owed
        const answer = () => act({ type: 'answer', option })
        if (card.kind === 'problem') return <AnswerButton key={label} label={label} detail={priceOf(costs[option], me.cash)} short={short} busy={busy} onClick={answer} />
        return (
          <Button key={label} disabled={short <= 0 && busy} aria-disabled={short > 0 || undefined} onClick={answer}>
            <TwoLines detail={`${priceOf(costs[option], me.cash)}${short > 0 ? `, ${money(short)} short` : ''}`}>{label}</TwoLines>
          </Button>
        )
      })}
    </ButtonRow>
  )
}

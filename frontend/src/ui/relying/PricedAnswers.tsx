import { GapNote } from '../afford/GapNote'
import { TwoLines } from '../afford/TwoLines'
import { money } from '../../net/money'
import type { Card, GameState, Player } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { shortfall } from '../logic/borrowing'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; costs: number[]; state: GameState; me: Player }

const priceOf = (cost: number) => (cost > 0 ? money(cost) : 'Free')

/** The answers to a letter or a problem with what each would cost, none of them made to look like the wise one. */
export function PricedAnswers({ card, costs, state, me, act, busy }: Props) {
  const dearest = Math.max(0, ...costs)
  const gap = shortfall(dearest, me, state)
  const answers = card.publicity?.answers ?? []
  return (
    <ButtonRow note={gap && <GapNote gap={gap} me={me} price={dearest} />}>
      {answers.map((label, option) => {
        const short = costs[option] > 0 ? costs[option] - me.cash : 0 // free stays free, whatever is owed
        const answer = () => act({ type: 'answer', option })
        if (card.kind === 'problem') return <AnswerButton key={label} label={label} detail={priceOf(costs[option])} short={short} busy={busy} onClick={answer} />
        return (
          <Button key={label} disabled={short <= 0 && busy} aria-disabled={short > 0 || undefined} onClick={answer}>
            <TwoLines detail={`${priceOf(costs[option])}${short > 0 ? `, ${money(short)} short` : ''}`}>{label}</TwoLines>
          </Button>
        )
      })}
    </ButtonRow>
  )
}

import type { ReactNode } from 'react'
import { BorrowRest } from '../afford/BorrowRest'
import { GapNote } from '../afford/GapNote'
import { money } from '../../net/money'
import type { GameState, Mending, Player } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { ButtonRow } from '../common/ButtonRow'
import { shortfall } from '../logic/borrowing'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { mending: Mending; state: GameState; me: Player; /** What may be done before answering. */ first?: ReactNode; /** A way out, for when none of the answers is free. */ children: ReactNode }

/** What could be done about it and what each would cost, none of them made to look like the wise one. In The Grind the rest may be borrowed,
 * except where the answer with a price is a crime, or only for fun. */
export function MendingAnswers({ mending: { answers, costs, notes }, state, me, act, busy, first, children }: Props) {
  const price = Math.max(0, ...costs)
  const gap = me.ring === 'inner' && state.card?.vat !== 'due' && !state.card?.hobby ? shortfall(price, me, state) : null
  return (
    <ButtonRow note={gap && <GapNote gap={gap} me={me} price={price} />}>
      {first}
      {answers.map((label, option) => {
        const cost = costs[option] ?? 0
        return <AnswerButton key={label} label={label} detail={notes?.[option] ?? (cost > 0 ? money(cost) : 'Free')} short={cost > 0 ? cost - me.cash : 0} busy={busy} onClick={() => act({ type: 'answer', option })} />
      })}
      {gap && <BorrowRest gap={gap} state={state} me={me} act={act} busy={busy} />}
      {!answers.some((_, option) => !costs[option]) && children}
    </ButtonRow>
  )
}

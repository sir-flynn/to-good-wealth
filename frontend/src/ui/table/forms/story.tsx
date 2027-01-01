import { money } from '../../../net/money'
import type { Card } from '../../../net/protocol'
import { AffairActions } from '../../affairs/AffairActions'
import { AffairNote } from '../../affairs/AffairNote'
import { LeaveIt } from '../../affairs/Choice'
import { Told } from '../../affairs/Told'
import { Answers } from '../../fame/Answers'
import { OutcomeNote } from '../../fame/OutcomeNote'
import { isAffair } from '../../logic/cardMoney'
import { cardMoves } from '../../logic/cardMoves'
import { hobbyFacts } from '../../logic/hobby'
import { mendingOf } from '../../logic/mending'
import { PricedAnswers } from '../../relying/PricedAnswers'
import { ProblemNote } from '../../relying/ProblemNote'
import { Figures } from '../Figures'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** What has changed hands already, where nothing was asked. */
function sumOf({ kind, cost = 0, gain = 0 }: Card) {
  if (kind === 'tax' && gain > 0) return { value: money(gain), what: 'paid back' }
  return cost > 0 ? { value: money(cost), what: 'already paid' } : null
}

/** The public, people with a problem, something to mend, a hobby, a contract abroad: whatever is told as a story, with priced answers. */
export function StoryForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const { publicity, hobby } = card
  const outcome = publicity?.outcome
  const settled = outcome ?? mendingOf(card)?.outcome ?? card.row?.outcome // what came of it is the news, and the question need not be asked again
  const sum = !publicity && !settled && sumOf(card)
  const does = { card, me, act, busy }
  return (
    <Told
      form={settled ? 'report' : 'story'}
      from={props}
      tale={!settled && card.body}
      figures={sum ? <Figures first={sum} /> : hobby && !settled && <Rows rows={hobbyFacts(hobby, me).slice(0, -1)} />} // what it gives has more words than a row holds
      news={settled?.text}
      asks={isAffair(card) ? <AffairActions {...does} state={state}><LeaveIt label={cardMoves(card, state, me).finish} act={act} busy={busy} /></AffairActions>
        : publicity?.costs ? <PricedAnswers {...does} costs={publicity.costs} />
          : <Answers {...does} />}
    >
      <ProblemNote card={card} cash={me.cash} />
      {outcome && <OutcomeNote card={card} outcome={outcome} />}
      <AffairNote card={card} me={me} />
    </Told>
  )
}

import { money } from '../../../net/money'
import type { Card } from '../../../net/protocol'
import { AffairActions } from '../../affairs/AffairActions'
import { AffairNote } from '../../affairs/AffairNote'
import { LeaveIt } from '../../affairs/Choice'
import { readingOf, Told } from '../../affairs/Told'
import { Answers } from '../../fame/Answers'
import { OutcomeNote } from '../../fame/OutcomeNote'
import { isAffair } from '../../logic/cardMoney'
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
  const reading = readingOf(card, state, me)
  const { theirs, watching, moves } = reading
  const { publicity, hobby } = card
  const outcome = publicity?.outcome
  const settled = outcome ?? mendingOf(card)?.outcome ?? card.row?.outcome // what came of it is the news, and the question need not be asked again
  const sum = !publicity && !settled && sumOf(card)
  const does = { card, me, act, busy }
  return (
    <Told
      form={settled && !theirs ? 'report' : 'story'}
      from={props}
      reading={reading}
      tale={(!settled || watching) && reading.tale}
      figures={sum ? <Figures first={sum} /> : hobby && !settled && <Rows rows={hobbyFacts(hobby, watching ? undefined : me).slice(0, -1).map(({ explain, ...fact }) => (theirs ? fact : { ...fact, explain }))} />} // what it gives has more words than a row holds
      news={settled?.text}
      asks={isAffair(card) ? <AffairActions {...does} state={state}><LeaveIt label={moves.finish} act={act} busy={busy} /></AffairActions>
        : publicity?.costs ? <PricedAnswers {...does} costs={publicity.costs} />
          : <Answers {...does} />}
    >
      <ProblemNote card={card} cash={me.cash} watching={watching} />
      {outcome && <OutcomeNote card={card} outcome={outcome} watching={watching} />}
      <AffairNote card={card} state={state} me={me} watching={watching} />
    </Told>
  )
}

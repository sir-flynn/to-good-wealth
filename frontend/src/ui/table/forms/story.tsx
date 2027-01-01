import { AffairActions } from '../../affairs/AffairActions'
import { AffairNote } from '../../affairs/AffairNote'
import { Besides, isSunk } from '../../affairs/Besides'
import { readingOf } from '../../affairs/reading'
import { Done, Told } from '../../affairs/Told'
import { HardshipNote } from '../../card/HardshipNote'
import { Button } from '../../common/Button'
import { money } from '../../../net/money'
import type { Card } from '../../../net/protocol'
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
export function StoryForm({ card, state, me, act, busy }: FormProps) {
  const { theirs, watching, moves, tale } = readingOf(card, state, me)
  const { publicity, hobby } = card
  const { outcome } = publicity ?? {}
  const settled = outcome ?? mendingOf(card)?.outcome ?? card.row?.outcome // what came of it is the news, and the question need not be asked again
  const sum = !publicity && !settled && sumOf(card)
  const does = { act, busy }
  return (
    <Told
      form={settled && !theirs ? 'report' : 'story'}
      card={card}
      theirs={theirs}
      tale={(!settled || watching) && tale}
      figures={sum ? <Figures first={sum} /> : hobby && !hobby.outcome && <Rows rows={hobbyFacts(hobby, watching ? undefined : me).slice(0, -1)} />} // what it gives has more words than a row holds
      news={settled?.text}
      answers={moves.finish && (
        !moves.accept ? <Done label={moves.finish} {...does} />
          : isAffair(card) ? <AffairActions card={card} state={state} me={me} {...does}><Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'done' })}>{moves.finish}</Button></AffairActions>
            : publicity?.costs ? <PricedAnswers card={card} costs={publicity.costs} me={me} {...does} />
              : <Answers card={card} {...does} />
      )}
    >
      {isSunk(state) && <HardshipNote state={state} myId={me.id} />}
      <ProblemNote card={card} cash={me.cash} watching={watching} />
      {outcome && <OutcomeNote card={card} outcome={outcome} watching={watching} />}
      <AffairNote card={card} state={state} me={me} watching={watching} />
      <Besides card={card} state={state} me={me} watching={watching} />
    </Told>
  )
}

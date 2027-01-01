import { readingOf } from '../../affairs/reading'
import { Told } from '../../affairs/Told'
import { Answers } from '../Answers'
import type { FormProps } from '.'

/** What becomes of everything somebody built. All three are equals, since it changes no points. */
export function LastForm({ card, state, me, act, busy }: FormProps) {
  const { theirs, watching, moves: { finish, accept } } = readingOf(card, state, me)
  const choose = (option: 1 | 2) => act({ type: 'lastChoice', option })
  return (
    <Told
      form="story"
      card={card}
      theirs={theirs}
      tale={watching ? `That was the last turn ${watching} has. They are choosing what becomes of everything they built.` : card.body} // it is written to whoever is asked
      answers={finish && <Answers stacked only busy={busy} answers={[
        { label: finish, cue: accept ? 'ui-cancel' : 'ui-confirm', onPress: () => act({ type: 'done' }) },
        ...(accept ? [
          { label: 'Hand it on', cue: 'ui-confirm', onPress: () => choose(1) },
          { label: 'Give it away', cue: 'ui-confirm', onPress: () => choose(2) },
        ] : []),
      ]} />}
    />
  )
}

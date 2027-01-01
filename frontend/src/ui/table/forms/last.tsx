import { Choices, LeaveIt } from '../../affairs/Choice'
import { readingOf, Told } from '../../affairs/Told'
import { Button } from '../../common/Button'
import type { FormProps } from '.'

/** What becomes of everything somebody built. All three are equals, since it changes no points. */
export function LastForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const reading = readingOf(card, state, me)
  const way = (label: string, option: 1 | 2) => <Button cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'lastChoice', option })}><span>{label}</span></Button>
  return (
    <Told
      form="story"
      from={props}
      reading={reading}
      tale={reading.watching ? `That was the last turn ${reading.watching} has. They are choosing what becomes of everything they built.` : card.body} // it is written to whoever is asked
      asks={<Choices><LeaveIt label={reading.moves.finish} act={act} busy={busy} />{way('Hand it on', 1)}{way('Give it away', 2)}</Choices>}
    />
  )
}

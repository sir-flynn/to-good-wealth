import { Choices, LeaveIt } from '../../affairs/Choice'
import { readingOf, Told } from '../../affairs/Told'
import { Button } from '../../common/Button'
import text from '../../common/text.module.css'
import { offerCopy } from '../../logic/cardCopy'
import { takenCopy } from '../../logic/takenCopy'
import { Noticed } from '../../romance/Noticed'
import type { FormProps } from '.'

/** Somebody new, and what there was to notice about them. */
export function MeetingForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const reading = readingOf(card, state, me)
  const taken = !reading.theirs && takenCopy(card, me)
  return (
    <Told
      form="offer"
      from={props}
      reading={reading}
      tale={reading.tale}
      news={taken || ''}
      asks={<Choices stacked={false}><Button disabled={busy} onClick={() => act({ type: 'buy' })}>{offerCopy(card, me, state).accept}</Button><LeaveIt label={reading.moves.finish} act={act} busy={busy} /></Choices>}
    >
      {taken && <p className={text.note}>{taken}</p>}
      {card.partner && !card.taken && <Noticed partner={card.partner} watching={reading.watching} />}
    </Told>
  )
}

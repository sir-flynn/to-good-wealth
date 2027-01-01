import { Choices, LeaveIt } from '../../affairs/Choice'
import { Told } from '../../affairs/Told'
import { Button } from '../../common/Button'
import text from '../../common/text.module.css'
import { cardMoves } from '../../logic/cardMoves'
import { offerCopy } from '../../logic/cardCopy'
import { takenCopy } from '../../logic/takenCopy'
import { Noticed } from '../../romance/Noticed'
import type { FormProps } from '.'

/** Somebody new, and what there was to notice about them. */
export function MeetingForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const taken = takenCopy(card, me)
  return (
    <Told
      form="offer"
      from={props}
      tale={card.body}
      news={taken || ''}
      asks={<Choices stacked={false}><Button disabled={busy} onClick={() => act({ type: 'buy' })}>{offerCopy(card, me, state).accept}</Button><LeaveIt label={cardMoves(card, state, me).finish} act={act} busy={busy} /></Choices>}
    >
      {taken && <p className={text.note}>{taken}</p>}
      {card.partner && !card.taken && <Noticed partner={card.partner} />}
    </Told>
  )
}

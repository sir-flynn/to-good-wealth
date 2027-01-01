import { Besides, isSunk } from '../../affairs/Besides'
import { Choices } from '../../affairs/Choice'
import { readingOf } from '../../affairs/reading'
import { Done, Told } from '../../affairs/Told'
import { HardshipNote } from '../../card/HardshipNote'
import { Button } from '../../common/Button'
import text from '../../common/text.module.css'
import { offerCopy } from '../../logic/cardCopy'
import { takenCopy } from '../../logic/takenCopy'
import { Noticed } from '../../romance/Noticed'
import type { FormProps } from '.'

/** Somebody new, and what there was to notice about them. */
export function MeetingForm({ card, state, me, act, busy }: FormProps) {
  const { theirs, watching, moves: { finish, accept }, tale } = readingOf(card, state, me)
  const taken = !theirs && takenCopy(card, me)
  return (
    <Told
      form="offer"
      card={card}
      theirs={theirs}
      tale={tale}
      news={taken || ''}
      answers={finish && (accept ? (
        <Choices stacked={false}>
          <Button disabled={busy} onClick={() => act({ type: 'buy' })}>{offerCopy(card, me, state).accept}</Button>
          <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'done' })}>{finish}</Button>
        </Choices>
      ) : <Done label={finish} act={act} busy={busy} />)}
    >
      {isSunk(state) && <HardshipNote state={state} myId={me.id} />}
      {taken && <p className={text.note}>{taken}</p>}
      {card.partner && !card.taken && <Noticed partner={card.partner} watching={watching} />}
      <Besides card={card} state={state} me={me} watching={watching} />
    </Told>
  )
}

import type { Gift } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { nameOf, SUBJECT } from '../logic/court'
import { giftWords, tooLateForStamps } from '../logic/gifts'
import { listOf } from '../logic/words'
import type { DecisionProps } from '../turn/Decisions'

const PEACE = 3 // rounds in which nobody may sue whoever they kept a gift from

/** What it is and what it does. Keeping it may give up a case, so that is said before the choice. */
export function GiftChoice({ gift, state, me, act, busy }: DecisionProps & { gift: Gift }) {
  const { id, fromId, note } = gift
  const them = nameOf(state, fromId)
  const { what, does } = giftWords(gift, tooLateForStamps(state))
  const held = (me.grounds ?? []).filter(({ byId }) => byId === fromId).map(({ kind }) => SUBJECT[kind])
  const receive = (option: 0 | 1) => () => act({ type: 'receive', ref: id, option })
  return (
    <>
      <p><strong>{what}.</strong> <span className={text.body}>{does}</span></p>
      {note && <p className={text.body}>“{note}”</p>}
      {held.length > 0 && <p className={text.note}>You could take {them} to court over {listOf(held)}. Keep this, and that is forgiven.</p>}
      <ButtonRow>
        <AnswerButton label="Keep it" detail={`You cannot sue ${them} for ${PEACE} rounds.`} short={0} busy={busy} onClick={receive(0)} />
        <AnswerButton label="Send it back" detail={held.length > 0 ? 'Free, and you can still go to court.' : 'Free.'} short={0} busy={busy} onClick={receive(1)} />
      </ButtonRow>
    </>
  )
}

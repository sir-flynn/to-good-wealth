import { money } from '../../net/money'
import type { Suit } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { deed, nameOf } from '../logic/court'
import type { DecisionProps } from '../turn/Decisions'
import { OnDusk } from '../turn/Dealt'
import { Evidence } from './Evidence'

/** What this player is said to have done, what the court will hear, and what each answer costs and risks. What cash does not cover never stops an answer. */
export function SuitChoice({ suit, state, me, act, busy }: DecisionProps & { suit: Suit }) {
  const { id, fromId, harm, seen, settle, sorry, costs, lose } = suit
  const them = nameOf(state, fromId)
  const answers = [
    { label: 'Settle', detail: `Pay ${them} ${money(settle)}. It ends today, and your name is untouched.` },
    { label: 'Say sorry and pay for the harm', detail: `Pay ${them} ${money(sorry)}. It ends today, and your name slips a little.` },
    { label: 'Fight it in court', detail: `Pay ${money(costs)} now. Win: you get it back, and your name goes up. Lose: pay ${money(lose)} more, and it goes down.` },
  ]
  return (
    <>
      <p className={text.body}>{deed(suit, state)} It cost {them} {money(harm)}, and they want the court to make you pay.</p>
      <OnDusk><Evidence state={state} me={me} id={id} seen={seen} otherId={fromId} other={them} /></OnDusk>
      <ButtonRow note={Math.max(settle, sorry, costs) > me.cash && `You have ${money(me.cash)}. Anything you cannot pay today comes out of your next payday.`}>
        {answers.map(({ label, detail }, option) => (
          <AnswerButton key={label} label={label} detail={detail} short={0} busy={busy} onClick={() => act({ type: 'plead', ref: id, option: option as 0 | 1 | 2 })} />
        ))}
      </ButtonRow>
    </>
  )
}

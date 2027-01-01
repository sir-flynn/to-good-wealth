import { money } from '../../net/money'
import type { Ground } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { nameOf } from '../logic/court'
import { plural } from '../logic/words'
import type { DecisionProps } from '../turn/Decisions'
import { OnDusk } from '../turn/Dealt'
import { Evidence } from './Evidence'

/** Whether to sue, let it go or wait: what happened, what follows from suing, what the court would hear and what it could bring or cost. */
export function GroundsChoice({ ground, onWait, state, me, act, busy }: DecisionProps & { ground: Ground; onWait: () => void }) {
  const { id, byId, what, harm, left, seen, fee, win, lose } = ground
  const them = nameOf(state, byId)
  return (
    <>
      <p className={text.body}>{what} It cost you {money(harm)}.</p>
      <p className={text.body}>If you sue, {them} can settle, say sorry and pay, or fight. If they fight, the court decides on your next turn.</p>
      <OnDusk><Evidence state={state} me={me} id={id} seen={seen} otherId={byId} other={them} /></OnDusk>
      <ButtonRow>
        <AnswerButton
          label={`Sue ${them}`}
          detail={`${fee > 0 ? `Pay ${money(fee)} now, which you get back unless you lose.` : 'Free, because the court has had all it may take from you.'} Win in court: ${money(win)}. Lose: ${lose > 0 ? `pay ${money(lose)} more, and` : 'nothing more to pay, but'} your name goes down.`}
          short={fee - me.cash}
          busy={busy}
          onClick={() => act({ type: 'sue', ref: id })}
        />
        <AnswerButton label="Let it go" detail="Free, and your name goes up a little." short={0} busy={busy} onClick={() => act({ type: 'forgive', ref: id })} />
        <AnswerButton label="Decide later" detail={left > 1 ? `You have ${plural(left - 1, 'more turn')} after this one.` : 'If you roll without deciding, the chance has gone.'} short={0} busy={false} onClick={onWait} />
      </ButtonRow>
    </>
  )
}

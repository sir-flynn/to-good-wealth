import { money } from '../../net/money'
import { ButtonRow } from '../common/ButtonRow'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { owedVAT } from '../logic/vat'
import { TaxAnswers } from '../tax/TaxAnswers'
import { Emblem } from '../table/emblems/Emblem'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'

/** Somebody past the line who has not registered. They can say so before any roll, and it is always dearer to wait. */
export function VATDecision({ me, act, busy }: DecisionProps) {
  const late = me.vat?.late
  if (!late) return null
  const { owed, penalty, monthly, next, left } = late
  const pot = me.ministry?.pot ?? 0
  const all = owedVAT(late)
  return (
    <Decision
      title="You have yet to register for VAT"
      detail={`${money(all)} today, and ${money(next)} more at your next payday.`}
      sheet="Registering late"
      emblem={<Emblem name="envelope" square />}
      figures={<FactList facts={[
        { label: 'VAT you should have charged', value: money(owed) },
        { label: 'Penalty', value: money(penalty) },
        { label: 'To pay', value: money(all), strong: true },
        ...(pot > 0 ? [{ label: 'Set aside', value: money(pot) }] : []),
      ]} />}
      answers={<ButtonRow><TaxAnswers me={me} tax={all} pot={pot} monthly={monthly} labels={['Register and pay', 'Register, and ask for time']} busy={busy} onAnswer={(option) => act({ type: 'registerVat', option })} /></ButtonRow>}
    >
      <p className={text.body}>{left === 1 ? 'At your next payday the Ministry asks for itself, and the penalty is far larger.' : 'The Ministry has not asked yet. Saying so first keeps the penalty as small as it can be.'}</p>
      <p className={text.quiet}>The VAT in your till was never yours, so it does not count towards leaving The Grind.</p>
    </Decision>
  )
}

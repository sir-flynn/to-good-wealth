import { money } from '../../net/money'
import { ButtonRow } from '../common/ButtonRow'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { owedLate } from '../logic/tax'
import { Emblem } from '../table/emblems/Emblem'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { TaxAnswers } from './TaxAnswers'

/** A return in a drawer. It can be put right before any roll, and never gets cheaper. */
export function LateDecision({ me, act, busy }: DecisionProps) {
  const { ministry } = me
  if (!ministry?.late) return null
  const { late, pot } = ministry
  const { tax, fines, interest, monthly, next, left } = late
  const owed = owedLate(late)
  return (
    <Decision
      title="Your tax return is late"
      detail={`${money(owed)} today, and ${money(next)} more at your next payday.`}
      sheet="The envelope in the drawer"
      emblem={<Emblem name="envelope" square />}
      figures={<FactList facts={[
        { label: 'Tax', value: money(tax) },
        { label: 'Fines', value: money(fines) },
        ...(interest > 0 ? [{ label: 'Interest', value: money(interest) }] : []),
        { label: 'To pay', value: money(owed), strong: true },
        ...(pot > 0 ? [{ label: 'Set aside', value: money(pot) }] : []),
      ]} />}
      answers={<ButtonRow><TaxAnswers me={me} tax={owed} pot={pot} monthly={monthly} labels={['Send it and pay', 'Send it, and ask for time']} busy={busy} onAnswer={(option) => act({ type: 'sendReturn', option })} /></ButtonRow>}
    >
      <p className={text.body}>{left === 1 ? 'At your next payday the Ministry stops waiting, and collects it all.' : 'It costs more at every payday. The Ministry would much rather have it now, and bears no grudge.'}</p>
    </Decision>
  )
}

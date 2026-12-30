import type { Player } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { priceOf } from '../logic/priceOf'
import { canPayTax, inTime, taxLeft } from '../logic/tax'

interface Props { me: Player; tax: number; pot: number; monthly: number; labels: [string, string]; busy: boolean; onAnswer: (option: 0 | 1) => void }

/** Pay it, or pay it off. Time is only for somebody who cannot pay today, and says so. */
export function TaxAnswers({ me, tax, pot, monthly, labels: [pay, time], busy, onAnswer }: Props) {
  const left = taxLeft(tax, pot)
  const able = canPayTax(me, tax, pot)
  return (
    <>
      <AnswerButton label={pay} detail={left > 0 ? priceOf(left, me.cash) : 'Out of what you set aside'} short={left - me.cash} busy={busy} onClick={() => onAnswer(0)} />
      <AnswerButton label={time} detail={able ? 'Only if you cannot pay it all today' : inTime(monthly)} short={0} closed={able} busy={busy} onClick={() => onAnswer(1)} />
    </>
  )
}

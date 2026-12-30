import { money } from '../../net/money'
import type { LateReturn, Ministry, Player, TaxReturn } from '../../net/protocol'
import { plural } from './words'

export const MINISTRY = 'Ministry of Brown Envelopes'

const PAYMENTS = 6 // mirrors instalments in ministry.go

export const TAX_EXPLAINED = 'Tax comes off your wages before you see them. Nobody takes it off what your properties and businesses pay, so you send it yourself, every sixth payday.'

/** What a return costs today, less what was set aside. */
export const taxLeft = (tax: number, pot: number) => Math.max(0, tax - pot)

export const owedLate = ({ tax, fines, interest }: LateReturn) => tax + fines + interest

/** Whether they could pay it all today, and so may not ask for time. */
export const canPayTax = ({ cash }: Player, tax: number, pot: number) => cash >= taxLeft(tax, pot)

export const inTime = (monthly: number) => `${money(monthly)} a payday, for ${PAYMENTS} paydays`

/** What each answer to a return means, in the order of the answers. */
export const returnDetails = ({ tax, pot, monthly, fine }: TaxReturn) => [
  `${money(taxLeft(tax, pot))} now${pot > 0 ? `, and the ${money(pot)} set aside` : ''}`,
  inTime(monthly),
  `${money(fine)} more at once, and more again at every payday`,
]

/** When the next return is due, or that one is waiting for the card on the table. */
export function whenDue({ due = 0, dueIn }: Ministry): string {
  if (due > 0) return `${money(due)} is due as soon as you are done here`
  return dueIn === 1 ? 'due at your next payday' : `due in ${plural(dueIn, 'payday')}`
}

/** Whether there is anything to say about tax where room is short. */
export const hasTax = ({ toCome, pot, due, saving }: Ministry) => toCome > 0 || pot > 0 || saving || Boolean(due)

import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { shareLoan } from './borrowing'
import { paydayCost } from './runway'

/** A quiet word where saying yes takes most of the cash and leaves less than a month of expenses, or less than the next payday takes. It says nothing about whether it is worth it. */
export function tightNote(price: number, me: Player, monthly = 0): string | null {
  const left = me.cash - price
  if (me.ring !== 'inner' || price <= 0 || left < 0) return null
  const due = paydayCost(me, monthly)
  if (due > left) return `Leaves you ${money(left)}, and payday takes ${money(due)}.`
  if (left < price && left < me.finances.expenses) return `Leaves you ${money(left)}.`
  return null
}

/** What something that pays or costs every month comes to with the loan for it. */
export function afterLoan(me: Player, amount: number, monthly: number): string {
  const left = monthly - shareLoan(me, amount).monthly
  if (monthly < 0) return `With the loan, it costs you ${money(-left)} a month.`
  if (left === 0) return 'The loan costs exactly what it pays.'
  return left > 0 ? `Leaves ${money(left)} a month after the loan.` : `The loan costs ${money(-left)} more than it pays.`
}

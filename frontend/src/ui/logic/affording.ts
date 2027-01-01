import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { shareLoan } from './borrowing'
import { paydayCost, runwayOf } from './runway'
import { plural } from './words'

const SOON = 12 // paydays. Savings that last longer than this are no worry yet

/** A quiet word where saying yes takes most of the cash and leaves less than a month of expenses, or savings that will run out. It says nothing about whether it is worth it, nor how long savings last on a hotel stay, whose bill has yet to start. */
export function tightNote(price: number, me: Player, monthly = 0, stay = false): string | null {
  const left = me.cash - price
  if (me.ring !== 'inner' || price <= 0 || left < 0) return null
  const due = paydayCost(me, monthly)
  if (due > left) return `Leaves you ${money(left)}, and payday takes ${money(due)}.`
  const runway = runwayOf(me, { cash: -price, monthly })
  if (!stay && runway && runway.paydays <= SOON) return `Leaves you ${money(left)}, which lasts ${plural(runway.paydays, 'payday')} at ${money(runway.loss)} a month.`
  if (left < price && left < me.finances.expenses) return `Leaves you ${money(left)}.`
  return null
}

/** The same for a deal. What it does to a month is for the player to work out, so this says only what would be left, and when that would not see them past their next payday. */
export function dealNote(price: number, me: Player, monthly: number): string | null {
  const left = me.cash - price
  if (me.ring !== 'inner' || price <= 0 || left < 0) return null
  const then = runwayOf(me, { cash: -price, monthly })
  if (then?.paydays === 0) return `Leaves you ${money(left)}, which is not enough for your next payday.`
  if (then?.paydays === 1) return `Leaves you ${money(left)}, and your next payday would bring a fresh start.`
  const already = runwayOf(me, { cash: -price }) // without the deal, so that it gives nothing away
  if (already && already.paydays <= SOON) return `Leaves you ${money(left)}, and you already lose ${money(already.loss)} a month.`
  return left < price && left < me.finances.expenses ? `Leaves you ${money(left)}.` : null
}

/** What something that pays or costs every month comes to with the loan for it. */
export function afterLoan(me: Player, amount: number, monthly: number): string {
  const left = monthly - shareLoan(me, amount).monthly
  if (monthly < 0) return `With the loan, it costs you ${money(-left)} a month.`
  if (left === 0) return 'The loan costs exactly what it pays.'
  return left > 0 ? `Leaves ${money(left)} a month after the loan.` : `The loan costs ${money(-left)} more than it pays.`
}

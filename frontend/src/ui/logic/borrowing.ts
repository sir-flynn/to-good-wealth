import { money } from '../../net/money'
import type { GameAction, GameState, Player } from '../../net/protocol'
import { bankOpen, borrowLimit, LOAN_STEP, monthlyPayment } from './loans'

export const DEAR_LENDER = 'One Question Loans'

export const dearOwed = (me: Player) => me.loans.find(({ id }) => id === 'dear')?.balance ?? 0

const dearPrice = (me: Player) => me.dear?.price ?? 0

/** Most that both lenders would let a player have today. */
export const mostToBorrow = (me: Player) => borrowLimit(me) + (me.dear?.room ?? 0)

export interface LoanShare { bank: number; dear: number; bankCost: number; dearCost: number; monthly: number }

/** Who lends how much of this, and what each part costs a month. The bank comes first, as on the server. */
export function shareLoan(me: Player, amount: number): LoanShare {
  const bank = Math.min(amount, borrowLimit(me))
  const dear = amount - bank
  const bankCost = monthlyPayment(me, bank)
  const dearCost = (dear / LOAN_STEP) * dearPrice(me)
  return { bank, dear, bankCost, dearCost, monthly: bankCost + dearCost }
}

/** The move that borrows this much. It names what would then be owed to the dearer lender, or the server turns it down. */
export function borrowing(me: Player, amount: number): GameAction {
  const { dear } = shareLoan(me, amount)
  return { type: 'borrow', amount, ...(dear > 0 && { owed: dearOwed(me) + dear }) }
}

/** Who lends it, for a loan the bank will not give all of. The button beside it has what it costs in all. */
export function lenders(me: Player, amount: number): string | null {
  const { bank, dear } = shareLoan(me, amount)
  if (dear === 0) return null
  if (bank === 0) return `The bank will not lend this on your income, so it comes from ${DEAR_LENDER}.`
  return `${money(dear)} of it from ${DEAR_LENDER}.`
}

/** What each lender charges for its part, and the terms of the dearer one. */
export function aboutDear(me: Player, amount: number): string {
  const { bank, dear, bankCost, dearCost } = shareLoan(me, amount)
  const split = bank > 0 ? `The bank lends you ${money(bank)} for ${money(bankCost)} a month. ` : ''
  return `${split}${DEAR_LENDER} charges ${money(dearCost)} a month for ${money(dear)}. Paying that never makes the loan smaller: you owe all of it until you repay it, and before any other loan. It lends up to three months' salary, ${money(me.dear?.limit ?? 0)} for you, and asks nothing else.`
}

/** Why nobody lends more than this. */
export function ceiling(me: Player): string {
  if (!me.dear) return 'The bank stops at what your income can carry.' // an older server has nobody else
  if (mostToBorrow(me) === 0) return `Nobody will lend you more today. You owe ${DEAR_LENDER} ${money(dearOwed(me))}, which is three months' salary and the most they lend. The bank stops at what your income can carry. Repay some, or earn more each month.`
  return `The bank stops at what your income can carry, and ${DEAR_LENDER} at three months' salary, ${money(me.dear?.limit ?? 0)}.`
}

export interface Shortfall { short: number; borrow: number; /** Whether anybody would lend that much. */ inReach: boolean }

/** How far a price is out of reach, and the loan that would close the gap. */
export function shortfall(price: number, me: Player, state: GameState): Shortfall | null {
  const short = price - me.cash
  if (short <= 0) return null
  const borrow = Math.ceil(short / LOAN_STEP) * LOAN_STEP
  return { short, borrow, inReach: bankOpen(state, me) && borrow <= mostToBorrow(me) }
}

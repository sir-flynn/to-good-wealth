import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { borrowLimit, inSteps, LOAN_STEP, monthlyPayment } from './loans'

/** The bank keeps no list of everybody it has lent to, but these are the marks a loan leaves. */
const hasBorrowed = ({ loans, credit }: Player) =>
  loans.some(inSteps) || Boolean(credit && (credit.proven || credit.cooling > 0))

/** Introduces loans to somebody who has never had one, once they have found their feet and could borrow more than they hold. */
export function loanHint(me: Player, state: GameState): string | null {
  const limit = borrowLimit(me)
  if (!me.credit || hasBorrowed(me) || state.turnNo <= state.players.length || limit <= me.cash || state.closing) return null
  return `The bank lends up to ${money(limit)}, at ${money(monthlyPayment(me, LOAN_STEP))} a month per ${money(LOAN_STEP)}. It helps if what you buy pays more. See Money and loans.`
}

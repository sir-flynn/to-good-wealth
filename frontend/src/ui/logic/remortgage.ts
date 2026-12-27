import { money } from '../../net/money'
import type { GameAction, Player, Remortgage, RemortgageQuote } from '../../net/protocol'
import { hasEscaped } from './progress'

export const isHome = ({ id }: Remortgage) => id === 'home'

/** The bank's fee as a share of the whole new mortgage. */
export const feePercent = ({ fee, owed }: RemortgageQuote) => Math.round((fee * 100) / owed)

/** The move that takes a quote. It is named by the mortgage it leaves, not by an amount. */
export const takeQuote = ({ id }: Remortgage, { owed }: RemortgageQuote): GameAction => ({ type: 'remortgage', holdingId: id, owed })

/** The quote that turned one mortgage into the other, if one did. */
export const quoteTaken = (before: Remortgage, now: Remortgage): RemortgageQuote | undefined =>
  now.owed === before.owed ? undefined : before.quotes.find(({ owed }) => owed === now.owed)

/** What a bigger mortgage does to every month: more to pay on a home, less coming in from a property. */
export function monthlyChange(me: Player, remortgage: Remortgage, { monthly }: RemortgageQuote): string {
  if (!isHome(remortgage)) return `${money(monthly)} less passive income each month.`
  return `${money(monthly)} more to pay each month${me.fixed ? '' : ', at today\'s rate'}.`
}

/** What a property would bring in or cost from then on. A home only ever costs. */
export function monthlyResult(me: Player, { id }: Remortgage, { monthly }: RemortgageQuote): string | undefined {
  const holding = me.holdings.find((each) => each.id === id)
  if (!holding) return undefined
  const left = holding.cashflow - monthly
  if (left === 0) return 'It would then bring in nothing.'
  return left > 0 ? `It would still bring in ${money(left)} a month.` : `It would then cost you ${money(-left)} a month.`
}

/** Whether taking this would keep somebody in The Grind who is about to leave it. */
export function keepsInGrind(me: Player, remortgage: Remortgage, { monthly }: RemortgageQuote): boolean {
  const { passive, expenses } = me.finances
  const after = isHome(remortgage) ? { passive, expenses: expenses + monthly } : { passive: passive - monthly, expenses }
  return hasEscaped(me) && !hasEscaped({ ...me, finances: { ...me.finances, ...after } })
}

/** The reason for a refusal without the advice that follows it, for where there is little room. */
export const shortReason = ({ why = '' }: Remortgage) => why.split(/(?<=\.) /)[0]

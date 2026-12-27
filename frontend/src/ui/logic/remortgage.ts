import { money } from '../../net/money'
import type { Player, Remortgage, RemortgageQuote } from '../../net/protocol'
import { hasEscaped } from './progress'

export const isHome = ({ id }: Remortgage) => id === 'home'

/** The bank's fee as a share of the whole new mortgage. */
export const feePercent = ({ fee, owed }: RemortgageQuote) => Math.round((fee * 100) / owed)

/** What a bigger mortgage does to every month: more to pay on a home, less coming in from a property. */
export function monthlyChange(remortgage: Remortgage, { monthly }: RemortgageQuote): string {
  return `${money(monthly)} ${isHome(remortgage) ? 'more to pay' : 'less passive income'} each month`
}

/** Whether taking this would keep somebody in The Grind who is about to leave it. */
export function keepsInGrind(me: Player, remortgage: Remortgage, { monthly }: RemortgageQuote): boolean {
  const { passive, expenses } = me.finances
  const after = isHome(remortgage) ? { passive, expenses: expenses + monthly } : { passive: passive - monthly, expenses }
  return hasEscaped(me) && !hasEscaped({ ...me, finances: { ...me.finances, ...after } })
}

import type { Player } from '../../net/protocol'

/** Percentage of expenses covered now and with extra monthly income. 100 only once The Grind would really end. */
export function coverageAfter(player: Player, extra: number): { now: number; after: number } {
  const { passive, expenses } = player.finances
  const percent = (income: number) => {
    if (income > expenses) return 100
    return expenses > 0 ? Math.max(0, Math.min(99, Math.floor((income / expenses) * 100))) : 0
  }
  return { now: percent(passive), after: percent(passive + extra) }
}

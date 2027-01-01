import type { Player } from '../../net/protocol'

/** Percentage of expenses that passive income covers. 100 only once The Grind would really end. */
export function coverage({ finances: { passive, expenses } }: Player): number {
  if (passive > expenses) return 100
  return expenses > 0 ? Math.max(0, Math.min(99, Math.floor((passive / expenses) * 100))) : 0
}

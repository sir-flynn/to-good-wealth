import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { turnsLeft } from './closing'
import { hasEscaped } from './progress'

const GOOD_LIFE_MULTIPLE = 100 // what a pound a month in The Grind brings each payday outside it
const FIRST_PAYDAY = 100_000 // at least, for whoever walks out

/** What going now brings, and what staying still could. */
export function doorWords(state: GameState, me: Player): { go: string; stay: string } {
  const { passive, expenses } = me.finances
  const worth = state.closing?.worth
  const payday = Math.max(0, passive) * GOOD_LIFE_MULTIPLE
  const first = `Your first payday outside is ${money(Math.max(FIRST_PAYDAY, payday))}, and what you owe comes out of it.`
  const go = `${worth?.walk ?? 10} points for freedom. Everything you own comes with you. ${first}`
  if (turnsLeft(state, me) < 2) return { go, stay: 'No points for freedom, since this is your last turn.' }
  const freedom = worth?.freedom ?? 20
  if (hasEscaped(me)) return { go, stay: `${freedom} points. You have already earned your way out and, if nothing changes, you leave at the start of your next turn.` }
  const gap = expenses - passive + 1
  return { go, stay: `${freedom} points if you earn your way out. You need another ${money(gap)} a month. The door stays open, so you can still walk out on a later turn.` }
}

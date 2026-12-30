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
  const known = Math.max(0, (worth?.reputation ?? 40) - (me.craze?.mark ?? 0)) // the same whichever way they come out
  const go = `${worth?.walk ?? 10} points for freedom, and ${known} for reputation. Everything you own comes with you. ${first}`
  if (turnsLeft(state, me) < 2) return { go, stay: 'No points for freedom or reputation, since this is your last turn.' }
  const freedom = worth?.freedom ?? 20
  if (hasEscaped(me)) return { go, stay: `${freedom} points, and ${known} for reputation. You have already earned your way out and, if nothing changes, you leave at the start of your next turn.` }
  const gap = expenses - passive + 1
  return { go, stay: `${freedom} points, and ${known} for reputation, if you earn your way out. You need another ${money(gap)} a month. The door stays open, so you can still walk out on a later turn.` }
}

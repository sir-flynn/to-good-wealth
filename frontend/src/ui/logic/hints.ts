import { hasDream } from '../../net/hasDream'
import type { GameState, Loan, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { inSteps, repayLimit, setsFree } from './loans'
import { dreamGap, dreamOf, hasEscaped } from './progress'
import { problemAhead } from './relying'
import { listOf, plural } from './words'

/** The one thing worth aiming for this turn, in plain words. */
export function rollHint(me: Player, state: GameState): string {
  if (me.ring === 'inner') {
    const { passive, expenses } = me.finances
    if (hasEscaped(me)) return 'You have done it. Roll once more and, if nothing changes, you leave The Grind at the start of your next turn.'
    const gap = expenses - passive + 1
    if (passive === 0) return 'Roll to move. Buy things that pay you every month until they cover your expenses.'
    return `Roll to move. Another ${money(gap)} a month of passive income gets you out of The Grind.`
  }
  if (hasDream(me)) return `Roll to move. ${problemAhead(state, me) ?? (state.encore ? 'Nothing is counted now, so go where you like.' : 'What you own and what people think of you still bring points.')}`
  const dream = dreamOf(state, me)
  if (!dream) return 'Roll to move.'
  const gap = dreamGap(me, dream)
  if (gap.cash === 0 && gap.stamps === 0) return me.reserved ? 'You can buy your dream now, before you roll.' : 'Roll to move. The lit space on the board is where you buy your dream.'
  const needs = [gap.cash > 0 ? `${money(gap.cash)} more` : '', gap.stamps > 0 ? plural(gap.stamps, 'more stamp') : '']
  const count = gap.stamps > 0 ? ` You have ${me.stamps.length} of the ${dream.stamps}.` : ''
  const where = gap.stamps > 0 ? ' Hotels and visits give a stamp: the lit aeroplane spaces are visits.' : ''
  return `Roll to move. ${dream.name} needs ${listOf(needs.filter(Boolean))}.${count}${where}`
}

const saving = (loan: Loan, me: Player) => {
  const amount = repayLimit(loan, me)
  return (loan.payment * amount) / loan.balance
}

/** Points out the loan whose repayment would save most, once the player's cash covers it. */
export function repayHint(me: Player): string | null {
  if (me.ring === 'outer') return null
  const best = me.loans.reduce<{ loan: Loan; saves: number } | null>((found, loan) => {
    const saves = saving(loan, me)
    return saves > (found?.saves ?? 0) ? { loan, saves } : found
  }, null)
  if (!best) return null
  const { loan, saves } = best
  const what = inSteps(loan) ? `${money(repayLimit(loan, me))} to ${loan.id === 'bank' ? 'the bank' : loan.name}` : loan.id === 'tax' ? 'your tax' : `your ${loan.name.toLowerCase()}`
  return `Repaying ${what} would cut expenses by ${money(saves)} a month${setsFree(me, saves) ? ' and get you out of The Grind at the start of your next turn' : ''}. See Money and loans.`
}

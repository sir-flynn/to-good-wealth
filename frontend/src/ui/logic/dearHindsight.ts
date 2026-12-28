import { money } from '../../net/money'
import type { DearLoan, GameState, Player } from '../../net/protocol'
import { DEAR_LENDER } from './borrowing'
import { listOf, plural } from './words'

const OVER: Record<NonNullable<DearLoan['ended']>, string> = {
  repaid: 'You repaid it.',
  left: 'Your first payday in The Good Life cleared it.',
  freshStart: 'Then your savings ran out.',
}

function costOf({ cost, paydays, ended }: DearLoan): string {
  if (cost === 0) return ended ? 'It cost nothing, as no payday came in between.' : 'It has cost you nothing yet.'
  return `It ${ended ? 'cost' : 'has cost'} you ${money(cost)} over ${plural(paydays, 'payday')}${ended ? '' : ' so far'}.`
}

function cameOf({ bought, brought, cost, sold, ended }: DearLoan): string {
  if (bought.length === 0) return ''
  const things = listOf(bought)
  const held = !sold && (!ended || ended === 'repaid')
  const made = brought < 0 ? `lost you ${money(-brought)}` : `made you ${brought === 0 ? 'nothing' : money(brought)}`
  if (ended === 'freshStart' && !sold) return ` ${things} ${made}, then went with everything else.`
  const ahead = brought - cost
  const verdict = ahead === 0 ? 'exactly what the loan cost' : `${money(Math.abs(ahead))} ${ahead > 0 ? 'more' : 'less'} than the loan cost`
  return ` ${things} ${made}${held ? ' so far' : ''}${brought < 0 ? '' : `. That is ${verdict}`}.`
}

/** What a loan from the dearer lender cost in all, and what came of it. */
export const dearHindsight = (loan: DearLoan): string =>
  `You borrowed ${money(loan.lent)} from ${DEAR_LENDER}. ${costOf(loan)}${loan.ended ? ` ${OVER[loan.ended]}` : ''}${cameOf(loan)}`

/** Every such loan, the one still owed first and then the latest. */
export const dearLoans = ({ dear }: Player): DearLoan[] => (dear ? [...(dear.now ? [dear.now] : []), ...dear.past.toReversed()] : [])

/** A loan that came to this end within the last round of the table. */
export const justOver = (state: GameState, me: Player, how: DearLoan['ended']): DearLoan | undefined =>
  me.dear?.past.findLast(({ ended, turn }) => ended === how && state.turnNo - turn <= state.players.length)

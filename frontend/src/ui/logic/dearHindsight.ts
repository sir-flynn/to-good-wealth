import { money } from '../../net/money'
import type { DearLoan, GameState, Player } from '../../net/protocol'
import { DEAR_LENDER } from './borrowing'
import { sinceTheirRoll } from './closing'
import { listOf, plural } from './words'

function costOf({ lent, cost, paydays, bank = 0, bankCost = 0, ended }: DearLoan): string {
  const loan = `${money(lent)} from ${DEAR_LENDER} ${ended ? 'cost' : 'has cost'} you`
  const share = bankCost > 0 ? `, and ${money(bank)} from the bank ${money(bankCost)}` : ''
  if (cost === 0) return `${loan} nothing${ended ? ', as no payday came in between' : ' yet'}${share}.`
  return `${loan} ${money(cost)} in ${plural(paydays, 'payday')}${share}${ended ? '' : ' so far'}.`
}

const made = (amount: number) => (amount < 0 ? `lost you ${money(-amount)}` : `made you ${amount === 0 ? 'nothing' : money(amount)}`)

function cameOf({ bought, brought, cost, bankCost = 0, lost = 0, sold, ended }: DearLoan): string {
  if (bought.length === 0) return ''
  const things = listOf(bought)
  if (lost > 0) {
    const before = brought + lost // what came in before it all went
    return ` ${things} ${before === 0 ? '' : `${made(before)}, then `}went in a fresh start, with the ${money(lost)} you had put in.`
  }
  const soFar = !sold && (!ended || ended === 'repaid') ? ' so far' : ''
  if (brought < 0) return ` ${things} ${made(brought)}${soFar}.`
  const ahead = brought - cost - bankCost
  const loans = bankCost > 0 ? 'the loans' : 'the loan'
  const verdict = ahead === 0 ? `exactly what ${loans} cost` : `${money(Math.abs(ahead))} ${ahead > 0 ? 'more' : 'less'} than ${loans} cost`
  return ` ${things} ${made(brought)}${soFar}: ${verdict}.`
}

/** What a loan from the dearer lender cost, with anything the bank lent for the same thing, and what came of it. */
export const dearHindsight = (loan: DearLoan): string =>
  `${costOf(loan)}${loan.ended === 'left' ? ' Your first payday in The Good Life cleared it.' : ''}${cameOf(loan)}`

/** Every such loan, the one still owed first and then the latest. */
export const dearLoans = ({ dear }: Player): DearLoan[] => (dear ? [...(dear.now ? [dear.now] : []), ...dear.past.toReversed()] : [])

/** A loan that came to this end since this player last rolled. */
export const justOver = (state: GameState, me: Player, how: DearLoan['ended']): DearLoan | undefined =>
  me.dear?.past.findLast(({ ended, turn }) => ended === how && sinceTheirRoll(state, me, turn))

/** For the start of a turn: how a loan turned out, once it has been paid off here or on the way out of The Grind. */
export function dearNews(state: GameState, me: Player): string | null {
  const loan = justOver(state, me, me.ring === 'inner' ? 'repaid' : 'left')
  return loan ? dearHindsight(loan) : null
}

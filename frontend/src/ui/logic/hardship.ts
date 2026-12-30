import type { DearLoan, FreshStart, GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { DEAR_LENDER } from './borrowing'
import { freshStartMark } from './credit'
import { dearHindsight, justOver } from './dearHindsight'
import { monthlyPayment } from './loans'
import { MINISTRY } from './tax'
import { listOf } from './words'

export interface Hardship { title: string; lines: string[] }

/** What became of anything between them and the Ministry. */
function taxLine({ pot = 0, tax = 0 }: FreshStart, mine: boolean): string {
  const who = mine ? 'you' : 'they'
  const gone = pot > 0 ? `The ${money(pot)} ${who} had set aside for tax has gone too` : ''
  const off = tax > 0 ? `he ${money(tax)} ${who} owed the ${MINISTRY} is written off` : ''
  if (gone && off) return `${gone}, but t${off}.`
  return gone ? `${gone}.` : off && `T${off}.`
}

function startAgain(fresh: FreshStart, mine: boolean, who?: Player, loan?: DearLoan): Hardship {
  const others = mine && loan ? fresh.sold.filter((name) => !loan.bought.includes(name)) : fresh.sold // the loan's own story names what it bought
  const lost = [
    others.length > 0 ? `${listOf(others)} had to be sold` : '',
    fresh.cleared > 0 ? `the ${money(fresh.cleared)} borrowed ${fresh.dear === fresh.cleared ? `from ${DEAR_LENDER} ` : fresh.dear ? `from the bank and ${DEAR_LENDER} ` : 'from the bank '}is written off` : '',
  ].filter(Boolean).join(', and ')
  const tax = taxLine(fresh, mine)
  const marked = mine && who ? freshStartMark(who) : ''
  return {
    title: mine ? 'Your money ran out, so you get a fresh start.' : 'Their money ran out, so they get a fresh start.',
    lines: [
      ...(mine && loan ? [dearHindsight(loan)] : []), // first, as the lesson of it all
      ...(lost ? [`${lost[0].toUpperCase()}${lost.slice(1)}.`] : []),
      ...(tax ? [tax] : []),
      `${mine ? 'You have' : 'They have'} ${money(fresh.cash)} to begin again with, and ${mine ? 'miss' : 'will miss'} the next two turns.${marked && ` ${marked}`}`,
    ],
  }
}

/** What the latest roll forced on whoever's turn it is, if they could not cover a cost with cash. */
export function hardshipOf(state: GameState, myId: string): Hardship | null {
  const roll = state.lastRoll
  if (!roll || roll.playerId !== state.turnId) return null
  const mine = roll.playerId === myId
  const borrower = state.players.find(({ id }) => id === roll.playerId)
  if (roll.freshStart) return startAgain(roll.freshStart, mine, borrower, borrower && justOver(state, borrower, 'freshStart'))
  if (!roll.borrowed || !borrower) return null
  return {
    title: `${mine ? 'You' : 'They'} had to borrow ${money(roll.borrowed)}, which adds ${money(monthlyPayment(borrower, roll.borrowed))} a month.`,
    lines: mine ? ['You can repay it on your turn, under Money and loans. Your credit score will take a knock.'] : [],
  }
}

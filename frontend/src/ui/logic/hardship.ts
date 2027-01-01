import type { DearLoan, FreshStart, GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { DEAR_LENDER } from './borrowing'
import { freshStartMark } from './credit'
import { dearHindsight, justOver } from './dearHindsight'
import { monthlyPayment } from './loans'
import { MINISTRY } from './tax'
import { aJob, listOf, plural } from './words'

export interface Hardship { title: string; lines: string[] }

/** What became of anything between them and the Ministry. */
function taxLine({ pot = 0, tax = 0 }: FreshStart, mine: boolean): string {
  const who = mine ? 'you' : 'they'
  const gone = pot > 0 ? `The ${money(pot)} ${who} had set aside for tax has gone too` : ''
  const off = tax > 0 ? `he ${money(tax)} ${who} owed the ${MINISTRY} is written off` : ''
  if (gone && off) return `${gone}, but t${off}.`
  return gone ? `${gone}.` : off && `T${off}.`
}

/** It has happened to somebody before when they come away with a new job. */
function titleOf({ job }: FreshStart, mine: boolean): string {
  if (job) return mine ? 'It has happened again, and it is not the end. You start afresh.' : 'It has happened to them again, and it is not the end. They start afresh.'
  return mine ? 'Your money ran out, so you get a fresh start.' : 'Their money ran out, so they get a fresh start.'
}

/** What a second fresh start is, which is more of a new life than a punishment. */
const newLife = ({ job = '', cash }: FreshStart, mine: boolean): string[] => [
  `Somebody at the job centre was kind, and ${mine ? 'you are' : 'they are'} ${aJob(job)} now, with ${money(cash)} to begin with. ${mine ? 'You go' : 'They go'} back to the first space, and ${mine ? 'miss' : 'will miss'} no turns.`,
  `${mine ? 'Your' : 'Their'} family, ${mine ? 'your' : 'their'} stamps and ${mine ? 'your' : 'their'} pension come too.`,
]

function startAgain(fresh: FreshStart, mine: boolean, counted: boolean, who?: Player, loan?: DearLoan): Hardship {
  const others = mine && loan ? fresh.sold.filter((name) => !loan.bought.includes(name)) : fresh.sold // the loan's own story names what it bought
  const lost = [
    others.length > 0 ? `${listOf(others)} had to be sold` : '',
    fresh.cleared > 0 ? `the ${money(fresh.cleared)} borrowed ${fresh.dear === fresh.cleared ? `from ${DEAR_LENDER} ` : fresh.dear ? `from the bank and ${DEAR_LENDER} ` : 'from the bank '}is written off` : '',
  ].filter(Boolean).join(', and ')
  const tax = taxLine(fresh, mine)
  const marked = mine && who ? freshStartMark(who) : ''
  const [begin, ...keeps] = fresh.job ? newLife(fresh, mine) : [`${mine ? 'You have' : 'They have'} ${money(fresh.cash)} to begin again with, and ${mine ? 'miss' : 'will miss'} the next two turns.`]
  const open = counted && who?.comebacks?.find(({ kind, back }) => kind === 'broke' && !back)
  return {
    title: titleOf(fresh, mine),
    lines: [
      ...(mine && loan ? [dearHindsight(loan)] : []), // first, as the lesson of it all
      ...(lost ? [`${lost[0].toUpperCase()}${lost.slice(1)}.`] : []),
      ...(tax ? [tax] : []),
      `${begin}${marked && ` ${marked}`}`,
      ...keeps,
      ...(mine && open ? [`Leave The Grind after this, and coming back brings you ${plural(open.points, 'point')} on top of the 10.`] : []),
    ],
  }
}

/** What the latest roll forced on whoever's turn it is, if they could not cover a cost with cash. */
export function hardshipOf(state: GameState, myId: string): Hardship | null {
  const roll = state.lastRoll
  if (!roll || roll.playerId !== state.turnId) return null
  const mine = roll.playerId === myId
  const borrower = state.players.find(({ id }) => id === roll.playerId)
  if (roll.freshStart) return startAgain(roll.freshStart, mine, !state.encore, borrower, borrower && justOver(state, borrower, 'freshStart'))
  if (!roll.borrowed || !borrower) return null
  return {
    title: mine ? `You had to borrow ${money(roll.borrowed)}, which adds ${money(monthlyPayment(borrower, roll.borrowed))} a month.` : `They had to borrow ${money(roll.borrowed)}.`,
    lines: mine ? ['You can repay it on your turn, in your bank book. Your credit score will take a knock.'] : [],
  }
}

import type { FreshStart, GameState } from '../../net/protocol'
import { money } from '../../net/money'
import { monthlyPayment } from './loans'
import { listOf } from './words'

export interface Hardship { title: string; lines: string[] }

function startAgain(fresh: FreshStart, mine: boolean): Hardship {
  const lost = [
    fresh.sold.length > 0 ? `${listOf(fresh.sold)} had to be sold` : '',
    fresh.cleared > 0 ? `the ${money(fresh.cleared)} bank loan is written off` : '',
  ].filter(Boolean).join(', and ')
  const next = mine ? 'You have' : 'They have'
  return {
    title: mine ? 'Your money ran out, so you get a fresh start.' : 'Their money ran out, so they get a fresh start.',
    lines: [
      ...(lost ? [`${lost[0].toUpperCase()}${lost.slice(1)}.`] : []),
      `${next} ${money(fresh.cash)} to begin again with, and ${mine ? 'miss' : 'will miss'} the next two turns.`,
    ],
  }
}

/** What the latest roll forced on whoever's turn it is, if they could not cover a cost with cash. */
export function hardshipOf(state: GameState, myId: string): Hardship | null {
  const roll = state.lastRoll
  if (!roll || roll.playerId !== state.turnId) return null
  const mine = roll.playerId === myId
  if (roll.freshStart) return startAgain(roll.freshStart, mine)
  const borrower = state.players.find(({ id }) => id === roll.playerId)
  if (!roll.borrowed || !borrower) return null
  return {
    title: `${mine ? 'You' : 'They'} had to borrow ${money(roll.borrowed)}, which adds ${money(monthlyPayment(borrower, roll.borrowed))} a month.`,
    lines: mine ? ['You can repay it on your turn, under Money and loans. Your credit score will take a knock.'] : [],
  }
}

import type { GameState, Mine, Player, Quarter } from '../../net/protocol'
import { money } from '../../net/money'
import { paysThere, quarterName, runnerWords } from './quarters'

/** Whether everybody is being asked where their last money stands. */
export const isLastQuestion = ({ phase, card }: Pick<GameState, 'phase' | 'card'>): boolean => phase === 'card' && card?.kind === 'backing'

/** Whether this player still has to say. */
export const stillToSay = (state: GameState, myId: string, mine?: Pick<Mine, 'backing'> | null): boolean => isLastQuestion(state) && state.waiting.includes(myId) && !mine?.backing?.quarter

type Backing = NonNullable<Mine['backing']>

/** What somebody has to put somewhere, what it counts as and what there is to win. */
export const lastMoneyWords = ({ amount, strength }: Backing, worth = 0): string =>
  `You have ${money(amount)} left. It counts as ${money(strength)} a payday in one quarter, and each is worth ${worth} points. Which one?`

/** Who runs a quarter by what everybody can see, and what this player would have there. It says no more, since what the others do is for each to guess. */
export function rowWords(state: GameState, quarter: Quarter, me: Pick<Player, 'id' | 'holdings'>, { strength }: Backing): string {
  const own = paysThere(state, me, quarter.id)
  const level = !quarter.runnerId && own > 0 && own === quarter.strengths[0].pays // which has just been said
  if (own < 0) return `${runnerWords(state, quarter, me.id)} You: ${money(Math.max(0, own + strength))} with your money, as your things there lose ${money(-own)}.`
  const together = `${money(own + strength)} with your money.`
  if (quarter.runnerId === me.id) return `You run it, ${money(own)} a payday, or ${together}`
  return `${runnerWords(state, quarter, me.id)} You: ${own > 0 && !level ? `${money(own)}, or ` : ''}${together}`
}

/** For somebody who has nothing to answer: what they chose, or why they were not asked. */
export function settledWords(state: GameState, me: Player, backing?: Backing | null): string {
  if (backing?.quarter) return `Your money stands behind ${quarterName(state, backing.quarter)}. Only you know.`
  if (me.ring === 'inner') return 'This is only for whoever has reached The Good Life.'
  return backing ? 'You have said nothing, so the rules choose a quarter for you.' : 'You have no money left to put behind a quarter.'
}

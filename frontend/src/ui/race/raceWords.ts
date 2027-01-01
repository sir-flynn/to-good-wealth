import type { GameState, Player } from '../../net/protocol'
import { isLastQuestion } from '../logic/backing'
import { aloneAtLast, isLastRound, lastRoundWords, lastTurn } from '../logic/closing'
import { nextPoints } from '../logic/race'

/** What this player does about it: the nearest points there are, or how long there is once the last lap has been called. */
export function secondLine(state: GameState, me: Player): string {
  if (state.encore) return 'The result is safe. See the podium.'
  if (isLastQuestion(state)) return 'One last question for everybody, and then the count.'
  const [next] = nextPoints(state, me)
  if (state.closing) return [lastTurn(state, me)?.replace('Last round. ', '') ?? (aloneAtLast(state) ? `After this round ${lastRoundWords(state, me)}.` : 'One more turn each after this round.'), next && `Next ${next.points}: ${next.short}`].filter(Boolean).join(' ')
  return next ? `Next ${next.points}: ${next.short}` : 'You have every point there is.'
}

/** What stands in place of the flag's number once the last lap has been called. */
export const lastWords = (state: GameState): string | null => (state.closing ? (isLastRound(state) ? isLastQuestion(state) ? 'Last question' : 'Last turns' : 'Last lap') : null)

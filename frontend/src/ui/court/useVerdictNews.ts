import type { GameState, Player, Suit } from '../../net/protocol'
import { casesOf } from '../logic/court'
import { useOnceEach } from '../turn/useOncePerGame'

/**
 * The player's cases that have ended, on the first turn of theirs afterwards. The state keeps a case for a while and does not say when it
 * ended, so the page remembers which it has told.
 */
export function useVerdictNews(state: GameState, me: Player): Suit[] {
  const mine = state.phase === 'roll' && state.turnId === me.id
  const ended = mine ? casesOf(state, me).filter(({ phase }) => phase === 'over') : []
  const news = useOnceEach('tgw-cases', ended.map(({ id }) => id), state)
  return ended.filter(({ id }) => news.includes(id))
}

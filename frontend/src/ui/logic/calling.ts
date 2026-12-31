import type { GameState, Player } from '../../net/protocol'
import { listOf } from './words'

/** Whether a player may ask the table to agree to have the last lap now, or skip it because nobody else is left. */
export function mayCallTime({ closing, encore, call, callIn = 0 }: GameState): 'ask' | 'skip' | null {
  if (closing) return closing.skip ? 'skip' : null
  return encore || call || callIn > 0 ? null : 'ask'
}

/** Whether this player has yet to answer that. */
export const isAskedForTime = ({ call }: Pick<GameState, 'call'>, myId: string) => Boolean(call?.waiting.includes(myId))

export const namesOf = ({ players }: { players: Player[] }, ids: string[]) => listOf(players.filter(({ id }) => ids.includes(id)).map(({ name }) => name))

export const callWords = (state: GameState): string => `${namesOf(state, [state.call?.byId ?? '']) || 'Somebody'} would like to call time: this round, then one more turn each.`

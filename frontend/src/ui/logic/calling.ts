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

export const callWords = (state: GameState): string => `${namesOf(state, [state.call?.byId ?? '']) || 'Somebody'} asks whether to finish early: this round, and then one last turn each. The most points wins.`

/** How the others have answered so far, for whoever has still to say or has said already. */
export function answersSoFar({ call, players }: Pick<GameState, 'call' | 'players'>): string {
  if (!call) return ''
  const asked = players.filter(({ bot, id }) => !bot && id !== call.byId).length
  const agreed = asked - call.waiting.length
  return agreed > 0 ? `${agreed} of ${asked} ${agreed === 1 ? 'has' : 'have'} agreed.` : ''
}

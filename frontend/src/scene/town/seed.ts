import type { GameState } from '../../net/protocol'
import { chance } from './chance'
import { CHARACTERS, type Character } from './describe'

type Dealt = Pick<GameState, 'outer'> & { townSeed?: number }

/**
 * What everybody's towns are drawn from in this game: a number from the server. A game that was recorded without a server has none, and then it
 * comes from what was dealt onto the board. It is never the room's code, which outlives a game and which anybody with the link knows before it begins.
 */
export const townSeed = ({ townSeed: sent, outer }: Dealt): number =>
  sent ?? chance('towns', ...outer.map(({ place, dreamId }) => place?.id ?? dreamId ?? ''))

/** The kind of town on each street. The six at a table are all different. */
export function characterOn(street: number, seed: number): Character {
  const left = [...CHARACTERS]
  const dealt = CHARACTERS.map((_, i) => left.splice(chance(seed, 'character', i) % left.length, 1)[0])
  return dealt[street % dealt.length]
}

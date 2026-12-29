import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { dreamGap, dreamOf } from './progress'
import { plural } from './words'

/** Whether all that is left is to reach it. */
export function dreamReady(state: GameState, me: Player): boolean {
  const dream = me.ring === 'outer' && !hasDream(me) && dreamOf(state, me)
  if (!dream) return false
  const { cash, stamps } = dreamGap(me, dream)
  return cash === 0 && stamps === 0
}

export const dreamSpace = ({ outer }: GameState, { dreamId }: Player) => outer.findIndex((space) => space.dreamId === dreamId)

/** How far a player has to go to their dream. From its own space that is a whole lap. */
export function dreamAhead(state: GameState, me: Player): string {
  const lap = state.outer.length
  return `${plural(((dreamSpace(state, me) - me.pos + lap - 1) % lap) + 1, 'space')} ahead`
}

const target = (state: GameState, player: Player) => (player.ring === 'outer' && !hasDream(player) ? dreamOf(state, player)?.stamps : undefined)

/** A passport's count for small places: "10 of 13" while a dream in The Good Life still wants them. */
export function stampCount(state: GameState, player: Player): string {
  const needed = target(state, player)
  const count = player.stamps.length
  return needed === undefined || count > needed ? `${count}` : `${count} of ${needed}`
}

/** The same in words. */
export function stampWords(state: GameState, player: Player): string {
  const needed = target(state, player)
  const count = player.stamps.length
  if (needed === undefined) return plural(count, 'stamp')
  return count > needed ? `${plural(count, 'stamp')}, ${needed} needed` : `${count} of ${plural(needed, 'stamp')}`
}

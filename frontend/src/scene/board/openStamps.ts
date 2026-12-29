import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'

/** Visits that would earn this player a stamp they still need, on the turns when they are about to roll. */
export function stampSpaces(state: GameState, me: Player): number[] {
  if (state.phase !== 'roll' || state.turnId !== me.id || me.ring !== 'outer' || hasDream(me)) return []
  const wanted = state.dreams.find(d => d.id === me.dreamId)?.stamps ?? 0
  if (me.stamps.length >= wanted) return []
  const been = new Set(me.stamps.map(stamp => stamp.name))
  return state.outer.flatMap(({ kind, place }, pos) => (kind === 'visit' && place && !been.has(place.name) ? [pos] : []))
}

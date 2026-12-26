import type { DreamId, GameState } from './protocol'

/** The dream on the space where the player whose turn it is stands, if there is one. */
export function dreamHere({ players, turnId, outer }: GameState): DreamId | null {
  const player = players.find(({ id }) => id === turnId)
  return (player?.ring === 'outer' && outer[player.pos]?.dreamId) || null
}

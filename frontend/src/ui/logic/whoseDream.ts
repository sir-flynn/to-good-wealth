import { hasDream } from '../../net/hasDream'
import type { GameState } from '../../net/protocol'
import { listOf } from './words'

/** Whose dream the player whose turn it is has stopped at, or that nobody chose it. */
export function whoseDream({ players, turnId, outer }: GameState, myId: string): string | null {
  const visitor = players.find(({ id }) => id === turnId)
  const space = visitor?.ring === 'outer' ? outer[visitor.pos] : undefined
  if (!space?.dreamId) return null
  const dreamers = players.filter(({ dreamId }) => dreamId === space.dreamId)
  if (dreamers.length === 0) return `This is ${space.label}. It is nobody's dream in this game, so it only looks out to sea.`
  const names = listOf(dreamers.map(({ id, name }) => (id === myId ? 'you' : name)))
  if (dreamers.every(hasDream)) return `This is ${space.label}. It belongs to ${names}.`
  if (!dreamers.some(({ id }) => id === myId)) return `This is ${space.label}. It is the dream of ${names}.`
  const others = dreamers.filter(({ id }) => id !== myId).map(({ name }) => name)
  return `This is ${space.label}. It is your dream${others.length > 0 ? `, shared with ${listOf(others)}` : ''}.`
}

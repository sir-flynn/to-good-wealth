import type { GameState, Player } from '../../net/protocol'
import { plural } from './words'

const POSTCARD_EVERY = 10 // rounds, and one is on show for the round it comes in

/** Whether this player may go back to the result: the host, or anybody while the host is not there. */
export function mayStop({ players, hostId }: GameState, me: Player): boolean {
  return me.id === hostId || !players.find(({ id }) => id === hostId)?.connected
}

export function encoreWords({ encore }: GameState, me: Player): string {
  if (me.resting) return 'The others are playing on, and you are being played for. The result is safe.'
  const { rounds = 0, postcard } = encore ?? {}
  if (postcard && rounds % POSTCARD_EVERY === 0) return postcard
  return rounds === 0 ? 'Life goes on. The result is safe, and nothing is counted now. Tap the line about it to see the podium again.' : `Life goes on: ${plural(rounds, 'round')} since the end.`
}

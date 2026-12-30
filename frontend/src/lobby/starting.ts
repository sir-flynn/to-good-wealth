import type { GameState, Player } from '../net/protocol'
import { listOf } from '../ui/logic/words'

export const FEWEST_PLAYERS = 2
export const MOST_PLAYERS = 6

export type Seat = 'host' | 'ready' | 'choosing' | 'away'

/** Where somebody stands before a game. A host says that they are ready by starting it. */
export function seatOf({ id, bot, connected, ready }: Player, hostId: string): Seat {
  if (!bot && !connected) return 'away'
  if (id === hostId) return 'host'
  return ready ? 'ready' : 'choosing'
}

/**
 * Why the host cannot start yet, or what to know before they do. Somebody who has lost their connection holds nobody up, and the host need
 * not wait for the others either, as long as there is a game without them.
 */
export function startAdvice({ players, hostId }: GameState): { may: boolean; words: string | null; without?: string } {
  if (players.length < FEWEST_PLAYERS) return { may: false, words: 'Invite a friend or add a bot.' }
  const those = (seat: Seat) => players.filter((player) => player.id !== hostId && seatOf(player, hostId) === seat).map(({ name }) => name)
  const [choosing, away] = [those('choosing'), those('away')]
  if (choosing.length > 0) {
    const enough = players.length - choosing.length >= FEWEST_PLAYERS
    return { may: false, words: `Waiting for ${listOf(choosing)} to be ready.`, ...(enough && { without: choosing.length === 1 ? choosing[0] : 'them' }) }
  }
  if (away.length > 0) return { may: true, words: `${listOf(away)} ${away.length === 1 ? 'is' : 'are'} reconnecting. You can start without them.` }
  return { may: true, words: null }
}

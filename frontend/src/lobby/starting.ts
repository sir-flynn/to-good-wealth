import type { GameState, Player } from '../net/protocol'
import { listOf } from '../ui/logic/words'

export const FEWEST_PLAYERS = 2
export const MOST_PLAYERS = 6
const NAMED = 2 // more names than this push the players themselves off a small screen, where each says whether they are ready

export type Seat = 'host' | 'ready' | 'choosing' | 'away'

/** Where somebody stands before a game. A host says that they are ready by starting it. */
export function seatOf({ id, bot, connected, ready }: Player, hostId: string): Seat {
  if (!bot && !connected) return 'away'
  if (id === hostId) return 'host'
  return ready ? 'ready' : 'choosing'
}

interface Advice { may: boolean; words: string; /** Nobody else is there, so there is no game to start. */ alone?: true; without?: { name: string; ids: string[] } }

const waitingFor = (those: Player[]) => `Waiting for ${those.length > NAMED ? `${those.length} people` : listOf(those.map(({ name }) => name))} to be ready.`

/**
 * Why the host cannot start yet, or what to know before they do. Somebody who has lost their connection holds nobody up, and the host need
 * not wait for the others either, as long as there is a game without them.
 */
export function startAdvice({ players, hostId }: GameState): Advice {
  if (players.length < FEWEST_PLAYERS) return { may: false, alone: true, words: 'A game takes two. Add a bot or send the link.' }
  const those = (seat: Seat) => players.filter((player) => player.id !== hostId && seatOf(player, hostId) === seat)
  const [choosing, away] = [those('choosing'), those('away').map(({ name }) => name)]
  if (choosing.length > 0) {
    const enough = players.length - choosing.length >= FEWEST_PLAYERS
    const without = { name: choosing.length === 1 ? choosing[0].name : 'them', ids: choosing.map(({ id }) => id) }
    return { may: false, words: waitingFor(choosing), ...(enough && { without }) }
  }
  if (away.length > 0) return { may: true, words: `${listOf(away)} ${away.length === 1 ? 'is' : 'are'} reconnecting. You can start without them.` }
  return { may: true, words: 'Everybody is ready.' }
}

/** Who holds everybody up, for somebody who cannot start the game. */
export function guestAdvice({ players, hostId }: GameState, me: Player): string {
  const host = players.find(({ id }) => id === hostId)
  if (!host?.connected) return `Waiting for ${host?.name ?? 'the host'} to reconnect. If they don't, someone else becomes host.`
  if (!me.ready) return `${host.name} starts the game once everybody is ready.`
  const choosing = players.filter((player) => player.id !== me.id && seatOf(player, hostId) === 'choosing')
  return choosing.length > 0 ? waitingFor(choosing) : `Waiting for ${host.name} to start the game.`
}

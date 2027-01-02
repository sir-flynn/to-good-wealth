import type { Player } from '../net/protocol'
import type { Seat } from './starting'

/** The second line of a place card: who they are or what they are waiting for. */
export function seatWords({ bot }: Player, seat: Seat, isMe: boolean): string {
  if (isMe) return seat === 'host' ? 'You, host' : seat === 'ready' ? 'You, ready' : 'You, choosing'
  if (seat === 'away') return 'Reconnecting…'
  if (seat === 'host') return 'Host'
  return bot ? 'Bot' : seat === 'ready' ? 'Ready' : 'Still choosing'
}

/** The same in one short word, for six beside each other on a phone. */
export function seatWord(player: Player, seat: Seat, isMe: boolean): string {
  if (seat === 'host') return 'Host'
  if (seat === 'away' && !isMe) return 'Away'
  if (player.bot) return 'Bot'
  return seat === 'ready' ? 'Ready' : isMe ? 'Choosing' : 'Not yet'
}

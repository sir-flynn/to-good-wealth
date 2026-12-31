import type { Change, Cue } from './cue'
import { find, nearness } from './cue'

/** Somebody is honoured by the Palace: a short flourish as the sword comes down, and then the table. */
export function honourCues({ before, after, myId }: Change, at: number): Cue[] {
  return after.players.flatMap((player): Cue[] => {
    const was = find(before, player.id)
    if (!was || was.honour || !player.honour) return []
    const near = nearness(player.id, myId)
    return [{ id: 'sting-dream-ready', at: at + 300, gain: near }, { id: 'win-applause', at: at + 2600, gain: 0.5 * near }]
  })
}

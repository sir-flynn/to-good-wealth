import { find, nearness, type Change, type Cue } from './cue'

/** Fifteen minutes of fame: how it starts, each time it doubles, a cheque that should not have been signed, and a gift to everybody. */
export function crazeCues({ before, after, myId }: Change, at: number): Cue[] {
  if (after.legacy && !before.legacy) return [{ id: 'sting-giving', at }, { id: 'win-cheers', at: at + 1500, gain: 0.7 }]
  return after.players.flatMap((player): Cue[] => {
    const { craze } = player
    if (!craze) return []
    const near = nearness(player.id, myId)
    const earlier = find(before, player.id)?.craze
    if (!earlier) return [{ id: 'ui-notify', at: at + 250, gain: near }, { id: 'win-applause', at: at + 500, gain: 0.35 * near }]
    if (craze.minutes > earlier.minutes) return [{ id: 'boost', at: at + 250, gain: near }]
    return craze.spoiled && !earlier.spoiled && player.id === myId ? [{ id: 'sting-setback', at: at + 250 }] : []
  })
}

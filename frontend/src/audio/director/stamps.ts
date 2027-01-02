import type { Player } from '../../net/protocol'
import { TIMES } from '../../ui/table/times'
import { find, nearness, type Change, type Cue } from './cue'

const SECRET = 'The Piazza' // the one with the hidden door

/** Going somewhere: the car door, the place itself, then the passport. */
export function stampCues(change: Change, at: number): Cue[] {
  return change.after.players.flatMap((player) => {
    const earlier = find(change.before, player.id)?.stamps.length ?? player.stamps.length
    if (player.stamps.length <= earlier) return []
    return player.id === change.myId ? mine(change, player, at) : [{ id: 'stamp', at: at + 500, gain: 0.4 }]
  })
}

function mine({ after, motionOf, myId, calm }: Change, player: Player, at: number): Cue[] {
  const { card } = after
  if (card?.kind === 'giving') {
    if (player.ring === 'outer') return [{ id: 'stamp', at: at + 1200 }] // the rest comes with the speech
    return [
      { id: 'giving', at },
      { id: 'boost', at: at + 700 },
      { id: 'stamp', at: at + 1200 },
      { id: 'sting-giving', at: at + 300 },
    ]
  }
  const lands = at + (calm ? 0 : TIMES.answer + TIMES.stamp) // as it is seen to, on the card
  const cues: Cue[] = [{ id: 'stamp', at: lands }, { id: 'sting-stamp', at: lands + 100 }]
  if (card?.place) {
    cues.push({ id: card.place.name.includes(SECRET) ? 'visit-secret' : `visit-${card.place.category}`, at: at + 300, gain: nearness(player.id, myId) })
    if (motionOf(player.piece) === 'drive') cues.push({ id: 'car-door', at, gain: 0.7 })
  }
  return cues
}

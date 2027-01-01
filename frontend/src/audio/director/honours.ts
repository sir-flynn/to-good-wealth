import { LASTS_S, TOUCHES } from '../../scene/honours/plan'
import type { Change, Cue } from './cue'
import { find, nearness } from './cue'

const [first, second] = TOUCHES.map((seconds) => seconds * 1000)

/**
 * The ceremony for somebody honoured: its music, the sword in time with the one on the board, and the hall, which claps as the sword goes
 * and dies away with the last chord. With reduced motion the sword only stands there, and is not heard. A title that is taken back is
 * heard too, though not before the results have told of it.
 */
export function honourCues({ before, after, myId, calm }: Change, at: number): Cue[] {
  return after.players.flatMap((player): Cue[] => {
    const was = find(before, player.id)
    if (!was || Boolean(was.honour) === Boolean(player.honour)) return []
    const near = nearness(player.id, myId)
    if (!player.honour) return after.phase === 'over' ? [] : [{ id: 'sting-honour-lost', at: at + 300, gain: near }]
    const sword: Cue[] = [{ id: 'honour-draw', at: at + 200, gain: 0.6 * near }, ...[first, second].map((touch) => ({ id: 'honour-touch', at: at + touch, gain: 0.8 * near }))]
    return [{ id: 'sting-honour', at, gain: near }, ...(calm ? [] : sword), { id: 'honour-applause', at: at + LASTS_S * 1000, gain: 0.7 * near }]
  })
}

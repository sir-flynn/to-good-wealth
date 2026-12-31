import type { Player } from '../../net/protocol'
import { find, nearness, type Change, type Cue } from './cue'

const comeBack = ({ comebacks = [] }: Player) => comebacks.filter(({ back }) => back).length

/** The race: the last lap being called, the last round, the flag coming closer and somebody coming back from a loss. */
export function raceCues({ before, after, myId }: Change, at: number): Cue[] {
  if (after.phase === 'over' || after.encore) return []
  const cues: Cue[] = []
  if (after.closing && !before.closing) cues.push({ id: 'board-ring-change', at }, { id: 'win-cheers', at: at + 300, gain: 0.35 })
  else if (after.closing?.left === 1 && before.closing && before.closing.left > 1) cues.push({ id: 'board-ring-change', at, gain: 0.7 })
  else if (before.race && after.race && after.race.flag < before.race.flag) cues.push({ id: 'ui-notify', at, gain: 0.7 })
  for (const player of after.players) {
    const was = find(before, player.id)
    if (was && comeBack(player) > comeBack(was)) cues.push({ id: 'win-applause', at: at + 600, gain: 0.5 * nearness(player.id, myId) })
  }
  return cues
}

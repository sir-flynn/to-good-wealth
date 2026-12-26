import type { GameState } from '../../net/protocol'
import { find, type Change, type Cue } from './cue'

/** Whose move it is, missed turns, crossing to The Good Life, a dream coming within reach, and the end. */
export function turnCues(change: Change, at: number): Cue[] {
  const { before, after, myId } = change
  if (after.phase === 'over') return before.phase === 'over' ? [] : endCues(after.winnerId === myId, at)
  const cues: Cue[] = []
  const turnPassed = after.turnNo !== before.turnNo || after.turnId !== before.turnId
  if (turnPassed && after.turnId === myId) cues.push({ id: 'sting-turn', at })
  if (myId && after.turnId !== myId && after.waiting.includes(myId) && !before.waiting.includes(myId)) cues.push({ id: 'ui-notify', at: at + 600 })
  if (after.players.some((p) => p.skipTurns < (find(before, p.id)?.skipTurns ?? 0))) cues.push({ id: 'miss-turn', at, gain: 0.7 })
  for (const player of after.players) {
    if (player.ring !== 'outer' || find(before, player.id)?.ring !== 'inner') continue
    cues.push({ id: 'board-ring-change', at })
    if (player.id === myId) cues.push({ id: 'sting-escape', at: at + 300 })
  }
  if (dreamInReach(after, myId) && !dreamInReach(before, myId)) cues.push({ id: 'sting-dream-ready', at: at + 800 })
  return cues
}

const endCues = (won: boolean, at: number): Cue[] =>
  won
    ? [
        { id: 'sting-win', at },
        { id: 'win-applause', at: at + 1200, gain: 0.7 },
        { id: 'win-cheers', at: at + 3000 },
        { id: 'win-fireworks', at: at + 4000, gain: 0.7 },
      ]
    : [{ id: 'sting-other-wins', at }, { id: 'win-applause', at: at + 1200, gain: 0.4 }]

function dreamInReach(state: GameState, id: string | null): boolean {
  const player = find(state, id)
  const dream = state.dreams.find((d) => d.id === player?.dreamId)
  return !!player && !!dream && player.ring === 'outer' && player.cash >= dream.price && player.stamps.length >= dream.stamps
}

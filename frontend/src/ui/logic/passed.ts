import type { GameState, MissedWhy } from '../../net/protocol'
import { plural } from './words'

const WHY: Record<MissedWhy, [mine: string, theirs: string]> = {
  redundancy: ['You were made redundant', 'They were made redundant'],
  freshStart: ['Your money ran out, so you made a fresh start', 'Their money ran out, so they made a fresh start'],
}

/** For the line under a name. */
export const missing = (turns: number, why?: MissedWhy) =>
  `Misses ${plural(turns, 'turn')}${why ? `, ${why === 'redundancy' ? 'out of work' : 'starting again'}` : ''}`

/** Said of every turn that has just been passed over, since it goes by in a moment. */
export function passedNews({ passed = [], players }: GameState, myId: string): string[] {
  return passed.flatMap(({ playerId, why, left }) => {
    const mine = playerId === myId
    const name = mine ? 'You' : players.find(({ id }) => id === playerId)?.name
    if (!name) return [] // they have left since
    const reason = why ? ` ${WHY[why][mine ? 0 : 1]}.` : ''
    return [`${name} missed a turn.${reason} ${left > 0 ? `${left} more to miss.` : mine ? 'You are back next turn.' : 'They are back next turn.'}`]
  })
}

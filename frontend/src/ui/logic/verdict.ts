import type { GameState, Result, Score } from '../../net/protocol'
import { placeOf } from './closing'
import { listOf } from './words'

/** What settled it, where one part of the points did. */
const LEAD: Record<Exclude<Result['decided'], 'shared' | ''>, string> = {
  freedom: 'Leaving The Grind', dream: 'A dream come true', kept: 'What they run', comebacks: 'Coming back from a loss', lasting: 'What they built for everybody', reputation: 'A good name', quarters: 'The quarters they ran', cash: 'A little more cash',
}

/** What broke a tie, in the order the server looks at them. */
const TIE: Partial<Record<Result['decided'], string>> = { dream: 'the earlier dream', kept: 'more from what they run', cash: 'the most cash' }

const SMALLEST = 'the smallest thing'

/** The winners as the player reading would say it: "You win", "Bea and Ada share the win". */
export function headline(state: GameState, myId: string): string {
  const { winnerId, winner, result, scores = [] } = state
  const ids = result?.winnerIds ?? []
  if (ids.length > 1) {
    const names = ids.map((id) => (id === myId ? 'you' : scores.find(({ playerId }) => playerId === id)?.name ?? 'Somebody'))
    return `${listOf(names.sort((a, b) => Number(b === 'you') - Number(a === 'you'))).replace(/^you/, 'You')} share the win`
  }
  return winnerId === myId ? 'You win' : `${winner?.name ?? scores.find(({ playerId }) => playerId === winnerId)?.name ?? 'Somebody'} wins`
}

/** What put the winner ahead of whoever came next. */
export function decidedBy({ result, scores = [] }: GameState): string | null {
  const [first, next] = scores
  if (!result || !first || !next || result.decided === '') return null
  if (result.decided === 'shared') return 'Nothing at all could tell them apart, so the win is shared.'
  if (first.total === next.total) return `It was a tie, and ${TIE[result.decided] ?? SMALLEST} settled it.`
  return `${LEAD[result.decided]} made the biggest difference.`
}

/**
 * Why the game went the way it did: the points, a tie, or somebody overtaking the first to the flag. It goes by the scores, since they
 * still hold whoever has left the final screen.
 */
export function whyWon(state: GameState, myId: string): string | null {
  const { scores = [], result, closing } = state
  const [first, next] = scores
  if (!first || !next) return null
  const decided = decidedBy(state)
  const nameOf = ({ playerId, name }: Score) => (playerId === myId ? 'you' : name)
  if (first.total === next.total) {
    const level = scores.filter(({ total }) => total === first.total).map(nameOf)
    if (!result || result.decided === 'shared') return decided
    return `${listOf(level).replace(/^you/, 'You')} were level, and ${TIE[result.decided] ?? SMALLEST} settled it.`
  }
  const pioneer = scores.find(({ playerId }) => playerId === closing?.firstId)
  const passed = pioneer && pioneer !== first ? `${pioneer.playerId === myId ? 'You were' : `${pioneer.name} was`} first to the flag, but the most points wins.` : 'The most points wins.'
  const mine = scores.find(({ playerId }) => playerId === myId)
  const rest = mine && mine !== first ? `You came ${placeOf(state, myId)}, with ${mine.total}.` : `${next.name} came next, with ${next.total}.`
  return [passed, rest, decided].filter(Boolean).join(' ')
}

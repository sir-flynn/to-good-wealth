import type { GameState, Outcome, Player, Score, StyleId } from '../../net/protocol'
import { DOOR_ROUNDS, isLastRound } from './closing'
import { inSentence } from './craze'
import { listOf, plural } from './words'

export const signed = (change: number) => (change > 0 ? `+${change}` : `${change}`)

/**
 * What people make of somebody is still news: on the turn they became known or, once they have their dream, before the first roll they make
 * on a later turn. The turn that brought the dream has news enough of its own.
 */
export function justKnown({ turnNo }: Pick<GameState, 'turnNo'>, { fame, dreamTurn, rolled = 0 }: Player): boolean {
  if (!fame || fame.past.length > 0) return false
  return fame.since === dreamTurn ? dreamTurn < turnNo && rolled <= dreamTurn : fame.since === turnNo
}

export function reputationNews({ change, reputation }: Outcome): string {
  if (change === 0) return `Your reputation stays at ${reputation}.`
  return `Your reputation goes ${change > 0 ? 'up' : 'down'} by ${Math.abs(change)}, to ${reputation}.`
}

/** How long is left, for everybody, once the end is in sight, and what is different about it. */
export function closingNews({ closing, players }: Pick<GameState, 'closing' | 'players'>): string {
  if (!closing) return ''
  const left = isLastRound({ closing }) ? 'This is the last round.' : `The game ends in ${plural(closing.left, 'round')}.`
  if (closing.sealed) return `${left} The standings are sealed, so you see only your own points.`
  const grinding = players.some(({ ring }) => ring === 'inner')
  if (grinding && closing.left > DOOR_ROUNDS) return `${left} For the last ${DOOR_ROUNDS}, anybody still in The Grind may walk out.`
  return left
}

/** Where somebody's points came from. */
export function scoreLine({ dream, freedom, stamps, reputation, lasting = 0, kept = 0 }: Score, state: GameState, player?: Player): string {
  const parts = [dream > 0 ? `${dream} for the dream` : '', reputation > 0 ? `${reputation} for reputation` : '', stamps > 0 ? `${stamps} for stamps` : '', freedom > 0 ? `${freedom} for leaving The Grind` : '', kept > 0 ? `${kept} for what carries on` : '', lasting > 0 && state.legacy ? `${lasting} for ${inSentence(state.legacy.name)}` : '']
  const line = listOf(parts.filter(Boolean))
  return line || (player ? 'Still in The Grind' : 'Nothing yet')
}

export const STYLE_NAMES: Record<StyleId, string> = {
  showman: 'a showman', perfectionist: 'a perfectionist', recluse: 'a recluse', provocateur: 'a provocateur', builder: 'a builder',
}

/** Whose company would suit the public figure a player is turning into. */
export function suits(style: StyleId): string {
  const crowd = style === 'recluse' || style === 'perfectionist' || style === 'builder'
  return `As you are playing now, people would call you ${STYLE_NAMES[style]}. Somebody ${crowd ? 'who enjoys company' : 'who likes a quiet life'} would balance that best.`
}

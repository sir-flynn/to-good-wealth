import type { GameState, Outcome, Player, Score, StyleId } from '../../net/protocol'
import { isLastRound } from './closing'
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

/** How long is left, for everybody, once one player has their dream. */
export function closingNews({ closing, players }: GameState): string {
  if (!closing) return ''
  if (isLastRound({ closing, players })) return 'This is the last round.'
  const grinding = players.filter(({ ring }) => ring === 'inner').map(({ name }) => name)
  if (grinding.length > 0) {
    const early = closing.least > 1 ? `, and not for another ${plural(closing.least, 'round')} at least` : ''
    return `The game ends once ${listOf(grinding)} ${grinding.length === 1 ? 'has' : 'have'} left The Grind${early}. It ends in ${plural(closing.most, 'round')} whatever happens.`
  }
  return `The game ends in ${plural(closing.least, 'round')}.`
}

/** Where somebody's points came from. */
export function scoreLine({ dream, freedom, stamps, reputation, lasting = 0 }: Score, state: GameState, player?: Player): string {
  const parts = [dream > 0 ? `${dream} for the dream` : '', reputation > 0 ? `${reputation} for reputation` : '', stamps > 0 ? `${stamps} for stamps` : '', freedom > 0 ? `${freedom} for leaving The Grind` : '', lasting > 0 && state.legacy ? `${lasting} for ${inSentence(state.legacy.name)}` : '']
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

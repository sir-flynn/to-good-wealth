import type { GameState, Outcome, Player, Score, StyleId } from '../../net/protocol'
import { inSentence } from './craze'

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

export const STYLE_NAMES: Record<StyleId, string> = {
  showman: 'a showman', perfectionist: 'a perfectionist', recluse: 'a recluse', provocateur: 'a provocateur', builder: 'a builder',
}

/**
 * What sort of public figure somebody became and why, for the results. The reason goes with the player, and is written to them, so it is
 * turned round for everybody else. Whoever has left since keeps only the name, which is with their score.
 */
export function figureStory({ playerId, style }: Pick<Score, 'playerId' | 'style'>, players: Player[], myId: string): string | null {
  if (!style) return null
  const mine = playerId === myId
  const fame = players.find(({ id }) => id === playerId)?.fame
  const known = `People know ${mine ? 'you' : 'them'} as ${inSentence(style)}.`
  if (fame?.name !== style || !fame.why) return known
  return `${known} ${mine ? fame.why : fame.why.replace(/\bYou\b/g, 'They').replace(/\byou\b/g, 'they')}`
}

/** Whose company would suit the public figure a player is turning into. */
export function suits(style: StyleId): string {
  const crowd = style === 'recluse' || style === 'perfectionist' || style === 'builder'
  return `As you are playing now, people would call you ${STYLE_NAMES[style]}. Somebody ${crowd ? 'who enjoys company' : 'who likes a quiet life'} would balance that best.`
}

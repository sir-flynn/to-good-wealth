import type { GameState, Outcome, Player, StyleId } from '../../net/protocol'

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

/** Whose company would suit the public figure a player is turning into. */
export function suits(style: StyleId): string {
  const crowd = style === 'recluse' || style === 'perfectionist' || style === 'builder'
  return `As you are playing now, people would call you ${STYLE_NAMES[style]}. Somebody ${crowd ? 'who enjoys company' : 'who likes a quiet life'} would balance that best.`
}

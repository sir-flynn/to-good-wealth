import type { Fame, Finances, Player } from '../../net/protocol'

/** What everybody at the table may read of a player. */
const ALLOWED = [
  'id', 'name', 'colour', 'piece', 'bot', 'connected', 'asleep', 'still', 'ring', 'pos', 'dreamId', 'dreamTurn', 'stamps', 'cash', 'outerIncome', 'escapedTurn', 'skipTurns', 'skipWhy', 'boostTurns',
  'honour', 'resting', 'street', 'comebacks',
] as const satisfies (keyof Player)[]

/** A player as the others see them. Place cards, the card of whoever watches, the newspaper, the flag and the strips are given this and never a `Player`. */
export type PublicPlayer = Pick<Player, (typeof ALLOWED)[number]> & {
  /** For how near they are to leaving The Grind. */
  finances: Pick<Finances, 'passive' | 'expenses'>
  fame?: Pick<Fame, 'reputation' | 'style' | 'name'>
}

/** Only what is allowed, copied one by one, so that whatever is added to a player stays out until it is let in here. */
export function publicPlayer(player: Player): PublicPlayer {
  const { finances: { passive, expenses }, fame } = player
  return {
    ...(Object.fromEntries(ALLOWED.map((key) => [key, player[key]])) as Pick<Player, (typeof ALLOWED)[number]>),
    finances: { passive, expenses },
    ...(fame && { fame: { reputation: fame.reputation, style: fame.style, name: fame.name } }),
  }
}

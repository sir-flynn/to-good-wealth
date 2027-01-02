import type { Fame, Finances, Player } from '../../net/protocol'
import { fameStatus } from '../logic/craze'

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
  /** How long their fifteen minutes still last, "Half an hour of fame", while they do. */
  famous?: string
}

/** Only what is allowed, copied one by one, so that whatever is added to a player stays out until it is let in here. */
export function publicPlayer(player: Player): PublicPlayer {
  const { finances: { passive, expenses }, fame } = player
  const famous = fameStatus(player)
  return {
    ...(Object.fromEntries(ALLOWED.map((key) => [key, player[key]])) as Pick<Player, (typeof ALLOWED)[number]>),
    finances: { passive, expenses },
    ...(famous && { famous }),
    ...(fame && { fame: { reputation: fame.reputation, style: fame.style, name: fame.name } }),
  }
}

/** As far as the server tells how near somebody else is to leaving The Grind, in percent: see `seenFinances` there. */
export const TOLD_TO = 90

/** How much of their expenses their passive income covers. */
export interface Way {
  /** For a bar, 0 to 1. */
  part: number
  /** As words have it, and never under 0. */
  percent: number
  /** They may be nearer than that, which only they are told. */
  more: boolean
}

export function wayOf({ finances: { passive, expenses } }: Pick<PublicPlayer, 'finances'>, me: boolean): Way {
  const covers = expenses > 0 ? Math.max(0, passive / expenses) : 1
  const percent = Math.floor(covers * 100)
  const more = !me && percent >= TOLD_TO
  return more ? { part: TOLD_TO / 100, percent: TOLD_TO, more } : { part: Math.min(1, Math.floor(covers * 1000) / 1000), percent, more }
}

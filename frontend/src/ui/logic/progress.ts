import { hasDream } from '../../net/hasDream'
import { priceNow } from '../../net/priceNow'
import type { Dream, GameState, Player } from '../../net/protocol'

const share = (part: number, whole: number) => (whole > 0 ? Math.min(1, Math.max(0, part / whole)) : 1)

/** How much of the monthly expenses passive income covers, 0 to 1. */
export const grindProgress = (player: Player) => share(player.finances.passive, player.finances.expenses)

/** The Grind ends at the start of a turn once passive income is above expenses, not merely equal. */
export const hasEscaped = (player: Player) => player.finances.passive > player.finances.expenses

export const dreamOf = (state: GameState, player: Player): Dream | undefined =>
  state.dreams.find((d) => d.id === player.dreamId)

/** Their cash, with what they have already put down on it. */
export const towardsDream = ({ cash, reserved = 0 }: Player) => cash + reserved

export const cashProgress = (player: Player, dream: Dream) => share(towardsDream(player), priceNow(dream))
export const stampProgress = (player: Player, dream: Dream) => share(player.stamps.length, dream.stamps)

/** Told before they have both, since until then they might fear rolling past it. */
export const STOPS_AT_DREAM = 'Once you have the money and the stamps, you stop at your dream even if you would roll past.'

export interface DreamGap { cash: number; stamps: number }

export const dreamGap = (player: Player, dream: Dream): DreamGap => ({
  cash: Math.max(0, priceNow(dream) - towardsDream(player)),
  stamps: Math.max(0, dream.stamps - player.stamps.length),
})

/** The bar beside a player's cash. Money alone does not buy a dream, so once it is all there the bar turns to the stamps, and
 * with both there is nothing left to show. */
export function barOf(state: GameState, me: Player): Race | null {
  const { value } = raceOf(state, me)
  if (hasDream(me) && me.fame) return { value, label: `Reputation ${me.fame.reputation}` }
  const dream = me.ring === 'outer' && dreamOf(state, me)
  if (!dream || value < 1) return { value, label: `${Math.floor(value * 100)}% of ${dream ? 'dream' : 'expenses'}` }
  const stamps = stampProgress(me, dream)
  return stamps < 1 ? { value: stamps, label: 'Stamps' } : null
}

export interface Race { value: number; label: string }

/** The one bar that says how far along a player is: out of The Grind, then towards their dream, then as a public figure. */
export function raceOf(state: GameState, player: Player): Race {
  if (hasDream(player) && player.fame) return { value: player.fame.reputation / 100, label: 'Reputation' }
  const dream = player.ring === 'outer' && dreamOf(state, player)
  return dream
    ? { value: cashProgress(player, dream), label: 'Dream price in cash' }
    : { value: grindProgress(player), label: 'Expenses covered by passive income' }
}

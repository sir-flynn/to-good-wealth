import type { Dream, GameState, Player } from '../../net/protocol'

const share = (part: number, whole: number) => (whole > 0 ? Math.min(1, Math.max(0, part / whole)) : 1)

/** How much of the monthly expenses passive income covers, 0 to 1. */
export const grindProgress = (player: Player) => share(player.finances.passive, player.finances.expenses)

/** The Grind ends at the start of a turn once passive income is above expenses, not merely equal. */
export const hasEscaped = (player: Player) => player.finances.passive > player.finances.expenses

export const dreamOf = (state: GameState, player: Player): Dream | undefined =>
  state.dreams.find((d) => d.id === player.dreamId)

export const cashProgress = (player: Player, dream: Dream) => share(player.cash, dream.price)
export const stampProgress = (player: Player, dream: Dream) => share(player.stamps.length, dream.stamps)

export interface DreamGap { cash: number; stamps: number }

export const dreamGap = (player: Player, dream: Dream): DreamGap => ({
  cash: Math.max(0, dream.price - player.cash),
  stamps: Math.max(0, dream.stamps - player.stamps.length),
})

import type { GameState, Player } from '../../net/protocol'
import { coverOf } from './insurance'
import { canFix } from './rates'

export type DecisionKind = 'cover' | 'rate' | 'stay' | 'partner'

/** More than one of them needs the room that a laptop otherwise gives to the money. */
export const isCrowded = (state: GameState, me: Player) =>
  state.phase === 'roll' && state.turnId === me.id && openDecisions(state, me).length > 1

/** What a player may settle before they roll. Whatever rolling could take away comes first. */
export function openDecisions({ rates }: GameState, me: Player): DecisionKind[] {
  const open: Record<DecisionKind, boolean> = {
    cover: Boolean(coverOf(me).quote),
    rate: Boolean(rates && canFix(rates, me)),
    stay: Boolean(me.residency?.months.length),
    partner: me.partner?.status === 'seeing',
  }
  return (Object.keys(open) as DecisionKind[]).filter((kind) => open[kind])
}

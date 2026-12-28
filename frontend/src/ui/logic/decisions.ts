import type { GameState, Player } from '../../net/protocol'
import { coverOf } from './insurance'
import { canFix } from './rates'

export type DecisionKind = 'cover' | 'rate' | 'stay' | 'partner'

/** News that takes some reading: a first turn in The Good Life or in the public eye, or something in the papers. */
const hasNews = ({ turnNo }: GameState, { escapedTurn, fame }: Player) => escapedTurn === turnNo || fame?.past.length === 0 || Boolean(fame?.news)

/** More than one thing to settle, or news about this player. See useCrowded for news about everybody. */
export const isCrowded = (state: GameState, me: Player) =>
  state.phase === 'roll' && state.turnId === me.id && (openDecisions(state, me).length > 1 || hasNews(state, me))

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

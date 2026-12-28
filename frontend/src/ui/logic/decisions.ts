import type { GameState, Player } from '../../net/protocol'
import { coverOf } from './insurance'
import { canFix } from './rates'
import { isNewsToday } from './world'

export type DecisionKind = 'cover' | 'rate' | 'stay' | 'partner'

/** News that takes some reading: a first turn in The Good Life or in the public eye, something in the papers, or the event that touches everybody. */
const hasNews = ({ turnNo, world }: GameState, { escapedTurn, fame }: Player) =>
  escapedTurn === turnNo || fame?.past.length === 0 || Boolean(fame?.news) || Boolean(world && isNewsToday(world))

/** Either needs the room that a laptop otherwise gives to the money: more than one thing to settle, or news. */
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

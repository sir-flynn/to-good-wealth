import type { CardKind, GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { isLongRead } from '../logic/craze'
import { useLegacyNews } from './useLegacyNews'

/** They have facts to weigh up beside their words. */
const OFFERS = new Set<CardKind | undefined>(['approach', 'meeting'])

/** Whether the panel needs more room than usual. News of the gift is short, and what goes with it is on the board. */
export function useLongRead(state: GameState, me: Player, moving: boolean): boolean {
  const { legacy } = useLegacyNews(state, me)
  const asked = useGame((game) => Boolean(game.mine?.sleeping?.question)) && state.turnId === me.id && state.phase === 'card' && !moving
  return (isLongRead(state, moving) || asked || (state.phase === 'card' && OFFERS.has(state.card?.kind) && !moving)) && !legacy
}

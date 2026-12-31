// Moments of a game for the tests of what happens in a town.
import type { GameState, Happening, HappeningKind, Holding, Player } from '../../net/protocol'
import { game, player } from '../../audio/director/fixtures'

let seq = 0
export const flat = (id: string, plot: number, more: Partial<Holding> = {}): Holding => ({ id, kind: 'property', class: 'flat', name: 'Studio flat', price: 1, mortgage: 0, cashflow: 1, qty: 1, plot, ...more })
/** Something that weighs two, four with everything done to it. */
export const terrace = (id: string, plot: number, more: Partial<Holding> = {}) => flat(id, plot, { class: 'terrace', name: 'Pair of terraces', ...more })
export const told = (kind: HappeningKind, playerId: string, { id, plot }: { id?: string; plot?: number } = {}, more: Partial<Happening> = {}): Happening => ({ seq: ++seq, kind, playerId, holdingId: id, plot, shot: 1, ...more })
/** A table where each of these owns this. */
export const table = (owned: Record<string, Holding[]>, more: Partial<GameState> = {}): GameState =>
  game({ players: Object.entries(owned).map(([id, holdings]): Player => player(id, { holdings })), ...more })

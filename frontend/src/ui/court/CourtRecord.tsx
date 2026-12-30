import type { GameState, Player } from '../../net/protocol'

/** Every case this player is in or could bring, for the balance sheet. Empty until it is built. */
export const CourtRecord = (_: { state: GameState; me: Player }) => null

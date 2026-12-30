import type { GameState, Player } from '../../net/protocol'

/** What came of a case this player was in. Empty until it is built. */
export const CourtNews = (_: { state: GameState; me: Player }) => null

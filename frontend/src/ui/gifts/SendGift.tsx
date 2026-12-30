import type { GameState, Player } from '../../net/protocol'

/** Something for another player, from the list of who is at the table. Empty until it is built. */
export const SendGift = (_: { state: GameState; me: Player; to: Player }) => null

import type { GameState, Player } from '../../net/protocol'
import type { ActionSender } from '../turn/useAction'

/** Asks the table to agree on a last few rounds, on this player's turn. Empty until it is built. */
export const CallTime = (_: ActionSender & { state: GameState; me: Player }) => null

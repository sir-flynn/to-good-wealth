import type { GameState, Player } from '../../net/protocol'
import type { ActionSender } from '../turn/useAction'

/** Somebody has asked to call time, and this player may answer whoever's turn it is. Empty until it is built. */
export const CallVote = (_: ActionSender & { state: GameState; me: Player }) => null

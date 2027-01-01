import { createContext, type FC } from 'react'
import type { GameState, Player } from '../../net/protocol'
import type { ActionSender } from './useAction'

/** What the reel shows before a roll: all there is to read and to settle on one card, with the dice under it. Nothing on the table, where things have slips and the dice a block of their own. */
export const InReel = createContext<FC<ActionSender & { state: GameState; me: Player }> | null>(null)

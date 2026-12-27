import { createContext } from 'react'
import type { Call } from '../logic/call'

/** What the player at this screen is being waited for. Null outside a game, where the same sheets open too. */
export const CallContext = createContext<Call | null>(null)

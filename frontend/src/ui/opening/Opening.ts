import { createContext } from 'react'

/** Whether a player has read how their game begins, and how to say so. Null wherever there is no such beginning to read, as in the reel. */
export const Opening = createContext<{ read: boolean; carryOn: () => void } | null>(null)

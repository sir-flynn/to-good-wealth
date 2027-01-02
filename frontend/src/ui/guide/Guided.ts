import { createContext } from 'react'

/** Whether tips have a place here. They do in a game, and not in the reel, which plays the same cards to somebody who is only watching. */
export const Guided = createContext(false)

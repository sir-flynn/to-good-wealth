import { createContext } from 'react'

/** What this player has already been told that concerns the whole table: whose dreams have been won, and a change to the rules. And how to add to it. Kept above the panel, which a phone can fold away. */
export const SeenDreams = createContext<[string[], (seen: string[]) => void]>([[], () => {}])

import { createContext } from 'react'

/** Whose dreams this player has already been told about, and how to add to them. Kept above the panel, which a phone can fold away. */
export const SeenDreams = createContext<[string[], (seen: string[]) => void]>([[], () => {}])

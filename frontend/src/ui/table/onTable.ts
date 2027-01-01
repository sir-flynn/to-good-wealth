import { createContext, useContext } from 'react'

/** Whether this is drawn on the table rather than in the old frame, while both are there. Whoever lays the table says so to all that lies on it. */
export const OnTable = createContext(false)
export const useOnTable = () => useContext(OnTable)

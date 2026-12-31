import { createContext, useContext } from 'react'

/** The sheets a player can open over the board. */
export type PanelName = 'statement' | 'borrowing' | 'counting' | 'world' | 'row' | 'passport' | 'investor' | 'race' | 'table' | 'help' | 'reputation' | 'letters' | 'landmarks'
export type OpenPanel = (panel: PanelName) => void

/** For whatever stands too deep in a card to be handed the way to open one. */
export const PanelContext = createContext<OpenPanel>(() => {})
export const useOpenPanel = () => useContext(PanelContext)

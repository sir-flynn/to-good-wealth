import { createContext, useContext } from 'react'

/** The sheets a player can open over the board. `counting` and `court` are pages of the plate, and `owned` and `borrowing` of the bank book. */
export type PanelName = 'statement' | 'borrowing' | 'owned' | 'dream' | 'plate' | 'counting' | 'court' | 'world' | 'row' | 'passport' | 'investor' | 'race' | 'table' | 'help' | 'reputation' | 'letters' | 'landmarks'
export type OpenPanel = (panel: PanelName) => void

/** For whatever stands too deep in a card to be handed the way to open one. */
export const PanelContext = createContext<OpenPanel>(() => {})
export const useOpenPanel = () => useContext(PanelContext)

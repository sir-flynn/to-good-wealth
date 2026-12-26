/** The sheets a player can open over the board. */
export type PanelName = 'statement' | 'passport' | 'investor' | 'table' | 'help'
export type OpenPanel = (panel: PanelName) => void

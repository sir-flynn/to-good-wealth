/** The id of the panel that holds the current move, for whatever sends a player there. */
export const MOVE_PANEL = 'current-move'

/** Takes the keyboard there, for whatever is about to go from the page with the focus on it. */
export const toMove = () => document.getElementById(MOVE_PANEL)?.focus({ preventScroll: true })

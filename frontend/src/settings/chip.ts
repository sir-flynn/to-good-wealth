import { chipFor } from './device'
import type { Quality } from './levels'
import { useSettings } from './store'

/** The graphics chip this page asked for. A canvas keeps the one it was made with, so a new choice waits for a reload. */
export const CHIP = chipFor(useSettings.getState().quality)

export const needsReload = (chosen: Quality, asked = CHIP) => chipFor(chosen) !== asked

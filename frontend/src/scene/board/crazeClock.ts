import type { CrazeMinutes } from '../../net/protocol'

const NAMES: Record<CrazeMinutes, string> = { 15: '15 minutes', 30: '30 minutes', 60: 'An hour', 120: 'For good' }

/** How long somebody has been given to be famous, as the clock on the card has it. */
export const clockName = (minutes: CrazeMinutes) => NAMES[minutes]

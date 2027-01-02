import type { DinnerStage } from '../../scene/skyDinner/evening'
import type { Layers } from '../ambience'
import type { Cue } from './cue'

const GOING_UP: Layers = { 'amb-wind-high': 0.7, 'amb-city-night': 0.5 }
const AT_THE_TABLE: Layers = { 'amb-restaurant': 0.55, 'amb-city-night': 0.35, 'amb-wind-high': 0.2 }

/** What there is to hear at a table in the sky, in place of the terrace. Null at the board, and as soon as they are on the way home. */
export function dinnerLayers(stage: DinnerStage | null): Layers | null {
  if (stage === 'up') return GOING_UP
  return stage === 'table' || stage === 'after' ? AT_THE_TABLE : null
}

/** What is heard once as one stage follows another: the lens setting off, a cloche lifted off a plate, and the lens again on the way home. */
export function dinnerCue(before: DinnerStage | null, now: DinnerStage | null): Cue | null {
  if (before === now) return null
  if (now === 'up' || now === 'home') return { id: 'camera-move', at: 0, rate: 0.8 }
  return now === 'table' ? { id: 'visit-restaurant', at: 0 } : null
}

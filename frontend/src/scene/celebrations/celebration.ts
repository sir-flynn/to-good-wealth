import type { DreamId } from '../../net/protocol'
import type { Spot } from '../spaces'

/** Something at the table worth a little light. `mine` is for the player looking on, who sees their own a little larger. */
export type Celebration = { mine: boolean } & (
  | { kind: 'payday'; spot: Spot }
  | { kind: 'stamp'; spot: Spot }
  /** `marked` when the space itself now carries its owner's mark. */
  | { kind: 'deal'; spot: Spot; colour: string; marked: boolean }
  | { kind: 'setback'; spot: Spot }
  | { kind: 'bell'; spot: Spot }
  /** Leaving The Grind, from a space on the inner ring. */
  | { kind: 'escape'; from: Spot; colour: string }
  /** Flashbulbs for somebody suddenly famous, or still famous after all. */
  | { kind: 'flashes'; spot: Spot }
  /** Somebody gives in The Good Life, and says a few words: more of them for a larger gift. */
  | { kind: 'speech'; spot: Spot; colour: string; phrases: number }
  /** Somebody has changed the rules for the whole table. */
  | { kind: 'legacy' }
  | { kind: 'dream'; dreamId: DreamId }
  | { kind: 'win' }
)

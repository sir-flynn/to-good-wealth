import type { GameState } from '../../net/protocol'
import { RINGS, tileOf, type Vec3 } from '../layout'
import type { Spot } from '../spaces'

/** From the middle of a space to its outer edge, and along to a corner, in widths of a space. */
const OUT = 0.37
const TO_THE_CORNER = 0.36

export const same = (a: Spot, b: Spot) => a.ring === b.ring && a.pos === b.pos

/** Where the small sculpture of a place stands on its space: in the middle or, with pieces on it, on the outer edge, clear of them. */
export function sculptureAt({ ring, pos }: Spot, pieces: number): Vec3 {
  const { position: [x, y, z], out: [outX, outZ] } = tileOf(ring, pos)
  if (!pieces) return [x, y, z]
  const { pitch } = RINGS[ring]
  const along = pieces === 2 ? TO_THE_CORNER : 0 // two stand side by side across the middle, and more leave it free
  return [x + (outX * OUT - outZ * along) * pitch, y, z + (outZ * OUT + outX * along) * pitch]
}

/** The space of whoever has landed at a place, while their card is up. */
export function landedAt(state: GameState | null, marked: Record<string, Spot>, moving: string[]): Spot | null {
  if (!state || state.phase !== 'card' || !state.card || moving.length > 0) return null
  const spot = marked[state.turnId]
  return spot && state[spot.ring][spot.pos]?.place ? spot : null
}

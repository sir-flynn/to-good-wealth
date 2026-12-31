import { MathUtils } from 'three'
import type { How } from '../changes'

/** How far a building has got, each from 0 to 1. */
export interface Rise {
  /** How high its walls have been laid. */
  walls: number
  /** The roof comes down on them from a little way up. */
  roof: number
  /** What is fixed to it, and then what stands about it. */
  fittings: number
  things: number
  /** Its lamps, lit last. */
  lights: number
  /** How tall it all stands, for one that goes on up from what it was. */
  tall: number
  /** How brightly the edge that is being laid shines. */
  edge: number
}

export const STANDS: Rise = { walls: 1, roof: 1, fittings: 1, things: 1, lights: 1, tall: 1, edge: 0 }
const GONE: Rise = { walls: 0, roof: 0, fittings: 0, things: 0, lights: 0, tall: 1, edge: 0 }
/** What was there before something grew, as a share of what is there now. */
export const BEFORE = 0.72

const between = (from: number, to: number, share: number) => MathUtils.smoothstep(share, from, to)

/** The light has come down and opened before the first wall goes up under it. */
function goingUp(share: number): Rise {
  const walls = MathUtils.clamp((share - 0.08) / 0.5, 0, 1)
  return {
    walls, roof: between(0.52, 0.68, share), fittings: between(0.66, 0.78, share), things: between(0.74, 0.86, share), lights: between(0.8, 1, share), tall: 1,
    edge: between(0.04, 0.12, share) * (1 - between(0.56, 0.7, share)),
  }
}

/** What there is of a building after this share of its show. */
export function riseAt(how: How, share: number): Rise {
  if (how === 'rises') return share <= 0 ? GONE : share >= 1 ? STANDS : goingUp(share)
  if (how === 'leaves') {
    if (share >= 1) return GONE
    // the lights go first, and nothing shines on the way down
    const back = share < 0.3 ? 1 : 1 - (share - 0.3) / 0.7
    const { lights: _, edge: __, ...rest } = back >= 1 ? STANDS : goingUp(back * 0.86)
    return { ...rest, lights: 1 - between(0, 0.3, share), edge: 0 }
  }
  if (how === 'stretches') return { ...STANDS, tall: BEFORE + (1 - BEFORE) * between(0.12, 0.72, share), lights: 0.55 + 0.45 * between(0.7, 1, share) }
  return STANDS
}

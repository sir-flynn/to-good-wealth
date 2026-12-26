import { finish, PATTERN } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sea } from '../../kit/ground/sea'
import { smooth } from '../../kit/shapes/hull'
import { blend } from '../../kit/shapes/surface'
import { BUNGALOWS } from './plan'
import { LEVEL } from './land'

const water = { pattern: PATTERN.water }
const shallow = finish('#8db4b8', 0.08, { ...water, glow: 0.1 })
const lagoon = finish('#6688ae', 0.08, { ...water, glow: 0.1 })
const channel = finish('#545b96', 0.07, { ...water, glow: 0.1 })
const lamplit = finish('#a7c0b8', 0.08, { ...water, glow: 0.6 })

/** Pale over the sand flats, dark in the channel, and lit from the glass floors under the bungalows. */
function depth(x: number, z: number): Finish {
  const motu = Math.hypot((x - 1.5) / 1.02, z - 1.42)
  const island = Math.hypot((x + 0.18) / 1.16, (z + 0.98) / 0.42)
  const flats = Math.max(smooth(1.6, 1.02, motu), smooth(1.5, 1, island))
  const winding = z - 0.95 - 0.16 * Math.sin(x * 2.6)
  const deep = smooth(0.42, 0.1, Math.abs(winding)) * (1 - flats)
  const coral = 0.16 * Math.sin(x * 13 + z * 5) * Math.sin(z * 17 - x * 4)
  const base = deep > 0.02 ? blend(lagoon, channel, deep + coral) : blend(lagoon, shallow, flats + coral)
  const near = Math.min(...BUNGALOWS.map((at) => Math.hypot(x - at.x, z - at.z)))
  return blend(base, lamplit, 0.8 * smooth(0.36, 0.1, near))
}

export function lagoonWater(s: Sculptor, panels: number): void {
  sea(s, (x, z) => LEVEL + 0.0025 * Math.sin(x * 11 + z * 7) + 0.002 * Math.sin(z * 15 - x * 6), panels, depth)
}

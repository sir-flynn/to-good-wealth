import { FACE, MOUTH, NICHE, OUTER, outer, PLAZA, siq, SIQ_END, SUN } from './measures'
import { clamp, mix, rough, smooth } from '../../kit/noise'

// The lie of the rock: where its floors are, how far inside the cliff a spot lies, and how high the cliff stands there.

/** Metres from a spot to the edge of the plaza, less than nought within it. */
function toPlaza(u: number, v: number) {
  const { middle: [mu, mv], long, deep, square } = PLAZA
  const [x, z] = [u - mu, v - mv]
  const k = (Math.abs(x / long) ** square + Math.abs(z / deep) ** square) ** (1 / square)
  return k < 1e-3 ? -deep : Math.hypot(x, z) * (1 - 1 / k)
}
/** The Siq runs all but straight out, so a spot is as far from it as it is from it sideways. */
const toSiq = (u: number, v: number) => (v < MOUTH - 8 ? 99 : Math.abs(u - siq(v).u) * (1 - 0.3 * smooth(150, 400, v)) - siq(v).half + Math.max(0, v - SIQ_END))
function toOuter(u: number, v: number) {
  if (u < OUTER.from) return 99
  const { v: middle, half } = outer(Math.min(u, OUTER.to))
  return Math.abs(v - middle) * (1 - 0.35 * smooth(60, 130, u)) - half + Math.max(0, u - OUTER.to)
}
/** Metres inside the rock, or less than nought on a floor. */
export const inside = (u: number, v: number) => Math.min(toPlaza(u, v), toSiq(u, v), toOuter(u, v))

/** The height of a floor: the plaza's, and that of the Siq, which dips and climbs again on its way out. */
export const floorAt = (u: number, v: number) => (v > MOUTH && toSiq(u, v) < 60 ? siq(v).floor : 0)

/** How high the cliffs stand over the plaza. They are lowest to the south-east, where the morning comes in. */
export function topAt(u: number, v: number) {
  const home = smooth(20, -4, v) * 8 * smooth(75, 30, Math.abs(u))
  const notch = smooth(40, 9, Math.hypot((u + 40) * 0.8, v - 56)) * 27
  return 60 + home - notch + rough(u / 46, v / 46, 2, 3) * 22
}
/** The rock we stand up by hand gives way to the land as it is, between these distances. */
const [OURS, THEIRS] = [95, 165]
/** The height of the land over the rock, whatever it was before. */
export const landAt = (u: number, v: number, given: number) => mix(topAt(u, v), given, smooth(OURS, THEIRS, Math.hypot(u, v - 20)))

/** How coarse the grid of the ground is so far out, in metres. */
const cellAt = (far: number) => (far > 70 ? 9 + Math.max(0, far - 180) * 0.11 : 3)
/** How far back from the edge of a floor the ground has climbed to the top of the rock. */
export const climbed = (far: number) => cellAt(far) * 2.9
/** What the ground is made into. It lies under our floors and behind our cliffs, whatever its own grid is like there. */
export function groundAt(u: number, v: number, given: number) {
  const far = Math.hypot(u, v)
  if (far > 460) return given
  const land = landAt(u, v, given)
  const deep = inside(u, v)
  const cell = cellAt(far)
  const floor = floorAt(u, v) - 0.35
  if (land < floor + 2) return Math.min(land, floor)
  if (Math.abs(u) < NICHE + 4.5 && v < FACE && v > -13) return -0.4 // under the front itself
  return mix(floor, land - 2.5, smooth(cell * 1.5, cell * 2.8, deep))
}

/** Whether the morning sun reaches a spot, from 0 to 1, for a level that draws no shadows. */
export function sunAt(u: number, y: number, v: number) {
  let open = 1
  for (let t = 3; t < 120 && open > 0; t += t < 20 ? 3 : 6) {
    const [a, h, b] = [u + SUN[0] * t, y + SUN[1] * t, v + SUN[2] * t]
    if (h > 74) break
    const deep = inside(a, b)
    if (deep < 0.5 || (b < FACE && Math.abs(a) < NICHE && h < 44)) continue
    open = Math.min(open, clamp(0.5 + (h - Math.min(topAt(a, b), deep * 9)) / 6))
  }
  return open
}

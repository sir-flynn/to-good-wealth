import { MathUtils } from 'three'

/** The level the house and its garden stand on. */
export const GROUND = 0.13
/** The house runs along x about this line, a hipped wing at each end of the middle range. */
export const MIDDLE = -0.34
export const WING = { offset: 0.47, half: 0.24, back: -0.99, front: -0.24 }
export const RANGE = { back: -0.95, front: -0.47 }
export const EAVES = 0.62
export const LEFT = MIDDLE - WING.offset - WING.half
export const RIGHT = MIDDLE + WING.offset + WING.half
export const SUNROOM = { out: RIGHT + 0.3, back: -0.68, front: -0.31, top: 0.37 }

/** Sills and heights of the two floors of windows. */
export const LOWER = { y: GROUND + 0.075, height: 0.13 }
export const UPPER = { y: GROUND + 0.305, height: 0.115 }

export const TERRACE = { x: [LEFT + 0.02, SUNROOM.out + 0.03], front: 0.05, top: GROUND + 0.02 } as const
export const LAWN = { x: [-1.33, 0.6], back: 0.05, front: 0.64 } as const

const swell = (x: number, z: number, [cx, cz, reach, height]: readonly [number, number, number, number]) => {
  const t = Math.hypot(x - cx, z - cz) / reach
  return t >= 1 ? 0 : height * (1 - t * t) ** 2
}
/** How far a point lies beyond a span. */
const beyond = (value: number, from: number, to: number) => Math.max(from - value, 0, value - to)

/** The lie of the land: flat for the house and lawn, then rolling up to the beech clump and down to the plot's front edge. */
export function lie(x: number, z: number): number {
  const wild = 0.1 + swell(x, z, [1.08, -1.0, 1.25, 0.25]) + swell(x, z, [1.5, 0.5, 0.9, 0.09]) + swell(x, z, [-1.4, 1.5, 0.7, 0.05])
  const away = Math.hypot(beyond(x, -1.6, 0.62), beyond(z, -1.6, 0.67))
  return MathUtils.lerp(GROUND, wild, MathUtils.smoothstep(away, 0, 0.46))
}

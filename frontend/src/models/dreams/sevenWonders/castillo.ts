import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { placed } from '../../kit/placing/placed'
import { pane, slab } from '../../kit/shapes/slab'
import { squared } from '../../kit/turned/crisp'
import type { Profile } from '../../kit/turned/crisp'
import { limestone, litOpening, roseShade } from './finishes'

const BASE = 0.32
const TOP = 0.108
const HEIGHT = 0.285
const TIERS = 9
const RUN = BASE - TOP

/** El Castillo at Chichen Itza: nine sloping terraces, a stair up every side, serpents at the foot of the front one. */
export function castillo(s: Sculptor, high: boolean): void {
  const tier: Profile = Array.from({ length: TIERS }, (_, i) => {
    const half = BASE - (RUN * i) / TIERS
    const y = (HEIGHT * i) / TIERS
    return [[half, y], [half - 0.007, y + HEIGHT / TIERS]] as const
  }).flat()
  squared(s, [...tier, [0, HEIGHT]], limestone)

  const treads = high ? 16 : 7
  for (let side = 0; side < 4; side++) {
    placed(s, place(0, 0, 0, (side * Math.PI) / 2), (stair) => {
      const profile = Array.from({ length: treads }, (_, i) => {
        const z = BASE + 0.045 - ((RUN + 0.03) * i) / treads
        return [[z, (HEIGHT * i) / treads], [z, (HEIGHT * (i + 1)) / treads]] as const
      }).flat()
      const quarter = place(0, 0, 0, -Math.PI / 2)
      slab(stair, [[TOP - 0.02, 0], ...profile, [TOP - 0.02, HEIGHT]], [-0.05, 0.05], limestone, quarter)
      const rail = [[BASE + 0.062, 0], [BASE + 0.062, 0.016], [TOP + 0.024, HEIGHT + 0.012], [TOP - 0.02, HEIGHT + 0.012], [TOP - 0.02, 0]] as const
      for (const x of [-0.06, 0.05]) slab(stair, rail, [x, x + 0.01], limestone, quarter)
      if (side === 0) {
        for (const x of [-0.055, 0.055]) box(stair, [x - 0.011, x + 0.011], [0, 0.026], [BASE + 0.05, BASE + 0.1], limestone, { bevel: 0.006 })
      }
      if (!high) return
      // sunk panels along each terrace
      for (let i = 0; i < TIERS - 1; i++) {
        const half = BASE - (RUN * i) / TIERS
        const count = Math.max(1, 4 - Math.floor(i / 2.5))
        for (let k = 0; k < count; k++) {
          const x = 0.078 + ((half - 0.09) * (k + 0.5)) / count
          const y = (HEIGHT * (i + 0.28)) / TIERS
          for (const at of [-x, x]) pane(stair, [[at - 0.014, y], [at + 0.014, y], [at + 0.014, y + 0.014], [at - 0.014, y + 0.014]], half - 0.001, roseShade)
        }
      }
    })
  }

  // the temple on top, its door to the north stair
  const put = (x: Span, y: Span, z: Span) => box(s, x, y, z, limestone, { bevel: high ? 0.003 : 0 })
  put([-0.075, 0.075], [HEIGHT, HEIGHT + 0.052], [-0.068, 0.068])
  put([-0.081, 0.081], [HEIGHT + 0.052, HEIGHT + 0.06], [-0.074, 0.074])
  put([-0.073, 0.073], [HEIGHT + 0.06, HEIGHT + 0.074], [-0.066, 0.066])
  for (const x of [-0.026, 0, 0.026]) box(s, [x - 0.009, x + 0.009], [HEIGHT, HEIGHT + 0.04], [0.06, 0.07], litOpening)
}

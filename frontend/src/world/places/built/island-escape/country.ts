import { chance } from '../../kit/random'
import type { Country } from '../kind'
import { edge, go, MOUNTAIN, onBeach, OUT, sand, REEF } from './measures'

/** The sea lies as far under nought as the sand at the foot of the jetty stands over it. */
const SEA = -sand(edge(0))
const [NEAR, FAR] = [3590, 3890]

/** The strip of coral: a part of a ring about the mountain, low and level. */
function strip(x: number, z: number) {
  const [mx, mz] = [x - MOUNTAIN[0], z - MOUNTAIN[1]]
  const [far, turn] = [Math.hypot(mx, mz), Math.atan2(mx, -mz) * 180 / Math.PI - (OUT - 180)]
  const [out, along] = onBeach(x, z)
  const inner = Math.abs(along) < 300 ? edge(along) - out : far - NEAR
  return Math.abs(turn) < 32 ? Math.min(sand(inner), sand((FAR - far) * 0.8)) : -2
}
/** What else there is of the island: long green hills on both sides of its peak. The peak is ours. */
function hills(x: number, z: number) {
  const [mx, mz] = [x - MOUNTAIN[0], z - MOUNTAIN[1]]
  const ridge = (at: number, high: number, long: number, wide: number, back: number) => high * Math.exp(-(((mz - at) / long) ** 2)) * Math.max(0, 1 - ((mx + back) / wide) ** 2)
  return Math.max(ridge(1900, 210, 900, 800, 300), ridge(-1900, 190, 800, 750, 500), ridge(-3100, 120, 700, 600, 700), ridge(3300, 110, 700, 500, 200)) * (0.85 + 0.15 * Math.sin(mz / 170) * Math.sin(mx / 130)) - 12
}

const random = chance(16)
export const country: Country = {
  height: (x, z) => SEA + Math.max(strip(x, z), hills(x, z)),
  sea: { y: SEA, edge: Array.from({ length: 65 }, (_, i) => {
    const t = i < 32 ? i / 31 : 1 - (i - 32) / 31
    const along = (t - 0.5) * 2000
    return i === 64 ? go(go([0, 0], OUT, edge(-1000)), OUT - 90, -1000) : go(go([0, 0], OUT, i < 32 ? edge(along) : -(FAR - NEAR)), OUT - 90, along)
  }).flat() },
  trees: Array.from({ length: 700 }, () => {
    const along = (random() - 0.5) * 3000
    const [x, z] = go(MOUNTAIN, OUT - 180 + along / 3700 * 57.3, NEAR + 30 + random() * (REEF - NEAR - 290))
    return [x, z, 6 + random() * 9, 2.5 + random() * 2] as const
  }),
  colour: '#56703e',
}

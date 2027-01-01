import { chance } from '../../kit/random'
import type { Country } from '../kind'
import { mix, rough, smooth } from '../../kit/noise'

const random = chance(1212)

/** Metres at so many metres up the slope, which is to the north-east. */
function slope(up: number) {
  if (up > 0) return up < 100 ? up * 0.2 : up < 300 ? 20 + (up - 100) * 0.15 : 50 + (up - 300) * 0.11
  const down = -up
  return down < 100 ? -down * 0.19 : down < 300 ? -19 - (down - 100) * 0.34 : -87 - 330 * (1 - Math.exp(-(down - 300) / 700))
}

/** A hillside between ranges that stand one behind another in the east, and plains far below in the south-west with flat-topped hills on them. */
export const country: Country = {
  height(x, z) {
    const [far, up] = [Math.hypot(x, z), (x - z) * Math.SQRT1_2]
    const near = slope(up) + rough(x / 210, 1, z / 210, 4) * 22 * smooth(40, 420, far)
    if (far < 600) return near
    const east = smooth(-0.3, 0.45, (x * 0.94 - z * 0.34) / far)
    const a = Math.atan2(x, -z)
    /** A range so far off: sharp along its top, with spurs towards us. */
    const range = (at: number, deep: number, high: number, seed: number) => {
      const crest = high * (0.72 + 1.3 * rough(a * 5.2, seed, 1, 4) + 0.3 * Math.abs(rough(a * 15, seed, 2, 2)))
      return crest * Math.max(0, 1 - Math.abs(far - at * (1 + 0.5 * rough(a * 2.4, seed, 4, 2))) / deep) ** 0.8
    }
    const walls = east * Math.max(range(2300, 1100, 330, 3), range(4700, 1900, 800, 11), range(8800, 3600, 1550, 17))
    const hills = (1 - east) * smooth(2200, 5200, far) * smooth(0.02, 0.1, rough(x / 2100, 9, z / 2100, 4)) * 230
    return Math.max(-520, Math.min(1560, mix(near, Math.min(near, 40), smooth(600, 2500, far)) + walls + hills))
  },
  houses: Array.from({ length: 150 }, () => {
    const [a, r] = [random() * 6.283, 330 + random() ** 1.4 * 900]
    return [Math.sin(a) * r, Math.cos(a) * r, 5 + random() * 3, 7 + random() * 4, 3.2 + random() * 1.4] as const
  }),
  trees: Array.from({ length: 520 }, () => {
    const [a, r] = [random() * 6.283, 95 + random() ** 1.5 * 1100]
    const high = 6 + random() ** 2 * 13
    return [Math.sin(a) * r, Math.cos(a) * r, high, high * 0.22] as const
  }),
  streets: [1, 2].map((n) => [6 - n, ...Array.from({ length: 12 }, (_, i) => [(i - 5.5) * 130, (n === 1 ? 190 : -260) - (i - 5.5) * 34 + Math.sin(i * 1.3 + n) * 60]).flat()]),
  colour: '#64684a',
}

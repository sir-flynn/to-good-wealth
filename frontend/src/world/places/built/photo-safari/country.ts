import { chance } from '../../kit/random'
import type { Country } from '../kind'

const random = chance(61)
const hill = (x: number, z: number, [u, v]: readonly [number, number], wide: number, deep: number, high: number) => high * Math.exp(-(((x - u) / wide) ** 2) - ((z - v) / deep) ** 2)

/** Open country that falls a little to the west, rises to the east, and has its only hills in the west and south-west. */
/** What rain has cut into the hills: spurs and gullies, where they are high. */
const worn = (x: number, z: number, high: number) => high * (1 + 0.16 * Math.sin(z / 95 + Math.sin(x / 210) * 1.6) * Math.sin(x / 260 + 0.6) + 0.07 * Math.sin(z / 41 + x / 77) + 0.05 * Math.sin(x / 58 - z / 120))

export const country: Country = {
  height: (x, z) => (x < 0 ? -2 * (1 - Math.exp(x / 60)) : 8 * (1 - Math.exp(-x / 90))) + Math.max(0, z) * 0.02 * Math.exp(-Math.abs(z) / 400) + Math.sin(x / 130 + 1) * Math.cos(z / 170) * 0.7
    + worn(x, z, hill(x, z, [-3180, 180], 470, 520, 186) + hill(x, z, [-3300, -420], 420, 380, 120) + hill(x, z, [-3250, 980], 480, 420, 130) + hill(x, z, [-2700, 420], 300, 260, 60)) + hill(x, z, [-8300, 4600], 1500, 1900, 262) + hill(x, z, [-5200, 2900], 900, 1100, 120),
  houses: [[-310, -490, 16, 10, 5], [-282, -528, 16, 10, 5], [-250, -565, 16, 10, 5]],
  trees: Array.from({ length: 180 }, (_, i) => {
    const [far, turn] = [430 + random() * 900, i * 2.39996]
    return [Math.cos(turn) * far, Math.sin(turn) * far, 4 + random() * 4, 3 + random() * 2] as const
  }),
  colour: '#a08a55',
}

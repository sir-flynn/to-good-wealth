import { chance } from '../../kit/random'
import type { Country } from '../kind'

const random = chance(1091)
/** A dry plain that falls a little to the river in the north-west. The trees stand in for those a map has beyond what is ours. */
export const country: Country = {
  height: (x, z) => (x - z) / 420 + Math.sin(x / 310) * 1.6 + Math.sin(z / 270 + 1) * 1.4 + Math.sin((x + z) / 97) * 0.35,
  trees: Array.from({ length: 420 }, () => {
    const [far, a] = [560 + random() ** 0.8 * 1900, random() * 6.283]
    return [Math.sin(a) * far, Math.cos(a) * far, 5 + random() * 6, 2.6 + random() * 2] as const
  }),
  colour: '#a5905c',
}

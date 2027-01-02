import { chance } from '../../kit/random'
import type { Country } from '../kind'

const random = chance(47)
/** A flat valley floor under old forest, the valley's side rising in the north and north-west, and a slow fall to the river in the south. */
export const country: Country = {
  height: (x, z) => {
    const up = -z * 0.82 - x * 0.45 - 200
    return (up > 0 ? Math.min(1050, up * 0.5 + up * up / 2600) : 0) - Math.max(0, Math.min(6, (z - 300) / 90)) + 0.5 * Math.sin(x / 48) * Math.cos(z / 61)
  },
  trees: Array.from({ length: 260 }, () => {
    const [a, out, high] = [random() * 6.283, Math.sqrt(0.07 + random() * 0.93) * 520, 24 + random() * 22]
    return [Math.sin(a) * out, Math.cos(a) * out, high, high * 0.15] as const
  }),
  colour: '#232e18',
}

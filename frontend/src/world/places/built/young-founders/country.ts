import { chance } from '../../kit/random'
import type { Country } from '../kind'
import { rect, flat } from '../curves'

const random = chance(1882)
/** The town beyond what is built by hand: brick and glass blocks of every height, in rows along streets that run as ours does. */
const [c, s] = [Math.cos(23 * Math.PI / 180), Math.sin(23 * Math.PI / 180)]
const toMap = (u: number, v: number) => [u * c - v * s, u * s + v * c] as const
const houses = Array.from({ length: 300 }, (_, i) => {
  const [row, column] = [Math.floor(i / 20) - 7, i % 20 - 9.5]
  const [x, z] = toMap(column * 46 + (row % 2) * 9, row * 62 + 8)
  return [x, z, 30 + random() * 8, 24 + random() * 12, 10 + random() ** 2 * 20] as const
}).filter(([x, z]) => Math.hypot(x, z) > 150 && Math.hypot(x, z) < 640 && !(z > 150 && z < 330))

/** All but flat, and falling a few metres to the canal in the south. */
export const country: Country = {
  height: (x, z) => -7 / (1 + Math.exp((150 - z) / 26)) + Math.sin(x / 110) * 0.5 + Math.sin(z / 140) * 0.3 - 0.1,
  houses,
  trees: Array.from({ length: 150 }, () => [(random() - 0.5) * 900, (random() - 0.5) * 900, 8 + random() * 6, 3 + random() * 2] as const).filter(([x, z]) => Math.hypot(x, z) > 160),
  streets: [-5, -4, -3, -2, 2, 3, 4, 5].map((n) => [9, ...toMap(-500, n * 62 - 23), ...toMap(500, n * 62 - 23)]),
  areas: { park: [rect(-260, 190, -150, 300)].map(flat) },
  colour: '#6f6a5f',
}

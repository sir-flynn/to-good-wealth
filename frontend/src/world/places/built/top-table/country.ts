import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import { flat, oval, rect } from '../curves'
import type { Country } from '../kind'

const random = chance(38)
/** White office blocks in rows, none much higher than another, on every side but the south. */
const houses = Array.from({ length: 90 }, (_, i) => {
  const [row, column] = [Math.floor(i / 15), i % 15 - 7]
  const [x, z] = [column * 105 + (row % 2) * 12, -190 - row * 95]
  return [x, z, 74 + random() * 18, 62 + random() * 14, 26 + random() * 14] as const
}).concat([[-182, 15, 60, 150, 21], [188, 14, 62, 140, 18], [-520, 60, 90, 150, 34], [430, 60, 90, 110, 36], [-520, 330, 110, 170, 24], [330, 420, 90, 320, 22]].map((each) => each as [number, number, number, number, number]))

/** A round basin and a broad river behind it, made up: the true ones have shores that no oval has. */
const POOL = { middle: [-235, 1460] as const, wide: 380, deep: 290 }
const wet = (x: number, z: number) => Math.max(1 - smooth(0.94, 1.06, Math.hypot((x - POOL.middle[0]) / POOL.wide, (z - POOL.middle[1]) / POOL.deep)), smooth(1960, 2000, z) * (1 - smooth(2380, 2420, z)))
const LEVEL = -18.9

/** Rising gently to the north and falling to the south, as Washington does there. */
export const country: Country = {
  height(x, z) {
    const dry = (z > 0 ? -1.6 - 9.4 * (1 - Math.exp(-z / 150)) - 4 * smooth(700, 1100, z) : 0.8 + Math.min(14, -z / 90)) + Math.sin(x / 70) * 0.4
    return dry + (LEVEL - 1.6 - dry) * wet(x, z)
  },
  water: [{ y: LEVEL, rings: [flat(oval([POOL.middle[0], POOL.middle[1]], POOL.wide, POOL.deep, 0, 345, 23))] }, { y: LEVEL, rings: [flat(rect(-5000, 1980, 5000, 2400))] }],
  houses,
  trees: Array.from({ length: 420 }, (_, i) => {
    const [side, z] = [i % 2 ? 1 : -1, 262 + random() * 330]
    return i % 3 ? [side * (150 + random() * 90), z, 11 + random() * 8, 4 + random() * 2] as const : [(random() - 0.5) * 900, -128 - random() * 60, 11 + random() * 7, 4 + random() * 2] as const
  }),
  streets: [[22, -700, -116, 700, -116], [16, -700, 258, 700, 258], [20, -245, -600, -245, 600], [20, 245, -600, 245, 600], [22, -700, 600, 700, 600]],
  areas: { park: [rect(-235, 270, 235, 590), rect(-110, -230, 110, -128)].map(flat) },
  colour: '#66704a',
}

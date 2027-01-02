import { chance } from '../../kit/random'
import { flat, oval } from '../curves'
import type { Country } from '../kind'

const random = chance(1917)
type House = readonly [number, number, number, number, number]
/** Offices of glass to the east, sheds to the north-east, and small houses beyond the trees. */
const offices: House[] = Array.from({ length: 16 }, (_, i) => [350 + (i % 4) * 78 + random() * 20, -330 + Math.floor(i / 4) * 105 + random() * 20, 46 + random() * 22, 18 + random() * 8, 11 + random() * 8])
const houses: House[] = Array.from({ length: 220 }, (_, i) => [-900 + (i % 22) * 62 + random() * 30, -560 - Math.floor(i / 22) * 48 - random() * 20, 10 + random() * 6, 8 + random() * 3, 7.5 + random() * 2])

/** A level field with a town to the north and a low wooded ridge far to the south and west. */
export const country: Country = {
  height: (x, z) => {
    const away = Math.hypot(x, z - 500)
    const way = Math.atan2(x, -z)
    return 72 * Math.max(0, Math.min(1, (away - 1700) / 2600)) * (0.72 + 0.28 * Math.sin(way * 7 + 1)) * (z > -400 ? 1 : 0.5)
  },
  houses: [...offices, ...houses],
  trees: Array.from({ length: 460 }, () => {
    const turn = -2.1 + random() * 3
    const away = 190 + random() * 330
    return [Math.sin(turn) * away * 1.2, -Math.cos(turn) * away, 13 + random() * 9, 4 + random() * 2.4] as const
  }),
  streets: [[9, -900, -345, 330, -300], [9, 330, -300, 330, 300], [8, 330, -60, 700, -60], [7, -1000, -540, 600, -520]],
  areas: { wood: [flat(oval([-330, -330], 260, 90)), flat(oval([1500, 900], 500, 260))], parking: [flat(oval([420, -60], 40, 30))] },
  colour: '#7f8a55',
}

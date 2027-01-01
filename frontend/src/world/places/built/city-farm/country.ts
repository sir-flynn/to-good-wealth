import { chance } from '../../kit/random'
import { flat, rect } from '../curves'
import type { Country } from '../kind'

const random = chance(21)
type House = readonly [x: number, z: number, wide: number, deep: number, high: number]
/** Rows of small houses with gardens between, and here and there a longer and higher block, as the east of any old city has. */
const rows = (x0: number, x1: number, z0: number, z1: number): House[] => {
  const all: House[] = []
  for (let z = z0; z < z1; z += 29 + random() * 6) for (let x = x0; x < x1;) {
    const sort = random()
    const wide = sort < 0.72 ? 26 + random() * 26 : 16 + random() * 22
    const high = sort < 0.72 ? 7.6 + random() * 2 : 10 + random() * 9
    all.push([x + wide / 2, z + random() * 5, wide, sort < 0.72 ? 8.6 : 12 + random() * 4, high])
    x += wide + (random() < 0.3 ? 16 : 5) + random() * 6
  }
  return all
}

/** Flat ground with a church, parks and the rows of the East End about it. Invented but for what anybody may see there. */
export const country: Country = {
  height: (x, z) => Math.sin(x / 190) * 0.5 + Math.cos(z / 230) * 0.4 - 0.4,
  houses: [...rows(215, 700, -260, 420), ...rows(110, 215, -260, -50), ...rows(-330, 215, -420, -160), ...rows(-180, 200, 140, 460), ...rows(-640, -290, -200, 360)],
  trees: Array.from({ length: 360 }, () => {
    const [a, r] = [random() * 6.283, 150 + random() ** 0.8 * 560]
    return [Math.sin(a) * r, Math.cos(a) * r, 7 + random() * 9, 2.6 + random() * 2.4] as const
  }),
  streets: [[12, -400, -204, 420, 94], [9, 62, -560, 62, 560], [8, -420, 115, 420, 42], [7, 212, -400, 212, 500], [6, -270, -420, -270, 420], [7, -400, 300, 420, 228], [6, 420, -300, 420, 460]],
  areas: { park: [rect(-262, -66, -64, 86), rect(67, 20, 205, 76)].map(flat), village: [flat(rect(70, -330, 420, 18))] },
  colour: '#6a6f52',
}

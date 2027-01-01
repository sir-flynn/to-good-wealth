import { chance } from '../../kit/random'
import type { Country } from '../kind'

const random = chance(66)
type House = readonly [x: number, z: number, wide: number, deep: number, high: number]
/** Pairs of houses along their streets, as London's outer suburbs have them, south of the railway and out to the west. */
const pairs = (x0: number, z0: number, across: number, rows: number): House[] => Array.from({ length: across * rows }, (_, i): House => {
  const [row, column] = [Math.floor(i / across), i % across]
  return [x0 + column * 17, z0 + Math.floor(row / 2) * 68 + (row % 2) * 30 + random() * 2, 13, 9, 7.5 + random()]
})
/** Sheds and yards of trade, lower and broader. */
const sheds = Array.from({ length: 16 }, (_, i): House => [250 + (i % 4) * 74, -150 + Math.floor(i / 4) * 84, 46 + random() * 18, 40 + random() * 20, 9 + random() * 4])

/** All but level, falling a little to the south, and rising gently far off. */
export const country: Country = {
  height: (x, z) => Math.sin(x / 260) * 1.1 - z / 240 + Math.max(0, Math.hypot(x, z) - 900) / 90,
  houses: [...pairs(-330, 268, 40, 8), ...pairs(-640, -190, 17, 8), ...sheds],
  trees: Array.from({ length: 420 }, (_, i) => {
    if (i % 3) return [-340 + random() * 690, 285 + random() * 280, 6 + random() * 6, 2.5 + random() * 1.6] as const
    return [-420 + random() * 840, 168 + random() * 26, 8 + random() * 5, 3 + random() * 2] as const
  }),
  streets: [[9, -700, 290, 700, 290], [9, -700, 358, 700, 358], [9, -700, 426, 700, 426], [12, -400, 236, 500, 236], [14, 232, -600, 232, 236], [12, -215, -560, -215, 236]],
  colour: '#68704a',
}

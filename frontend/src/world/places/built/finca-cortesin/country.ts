import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import { flat, oval } from '../curves'
import type { Country } from '../kind'

const RAD = Math.PI / 180
const random = chance(36)
const SEA = -125
/** The way to the sea, which lies two and a half kilometres off to the south-south-east. */
const DOWN = [Math.sin(155 * RAD), -Math.cos(155 * RAD)] as const
/** Green hills, each with its direction, distance, height and breadth: a row that sinks from the north-west to the west, a lower one in the north-east, and the land the mountain stands on. */
const HILLS = [
  ...[0, 1, 2, 3, 4].map((i) => [346 - 15 * i, 3800 - 220 * i, 430 - 62 * i, 880]), ...[0, 1].map((i) => [24 + 18 * i, 6000 - 1800 * i, 260 - 70 * i, 1200]), [8, 9800, 900, 2100],
]
  .map(([way, far, high, wide]) => [Math.sin(way * RAD) * far, -Math.cos(way * RAD) * far, high, wide] as const)

const height = (x: number, z: number) => {
  const down = x * DOWN[0] + z * DOWN[1]
  const hills = HILLS.reduce((sum, [hx, hz, high, wide]) => sum + high * Math.exp(-(((x - hx) ** 2 + (z - hz) ** 2) / (wide * wide))), 0)
  const fall = down > 0 ? -9 * smooth(0, 260, down) - 128 * smooth(200, 2700, down) : -down * 0.012
  return hills + fall + (Math.sin(x / 130) * Math.cos(z / 170) * 3.5) * smooth(150, 500, Math.hypot(x, z))
}

/** White villas in gardens, farther apart the farther off they are. */
const houses = Array.from({ length: 70 }, (_, i) => {
  const [a, r] = [(i * 137.5 + random() * 30) * RAD, 190 + i * 17 + random() * 40]
  return [Math.sin(a) * r, Math.cos(a) * r, 15 + random() * 6, 9 + random() * 3, 6 + random() * 2] as const
}).filter(([x, z]) => !(z < 0 && Math.abs(x) < -z * 0.3) && height(x, z) > SEA + 5)

/** Falling gently to the sea in the south and the east, and rising to the hills in the north. */
export const country: Country = {
  height,
  sea: { y: SEA, edge: [DOWN[0] * 2600 - DOWN[1] * 20000, DOWN[1] * 2600 + DOWN[0] * 20000, DOWN[0] * 2600 + DOWN[1] * 20000, DOWN[1] * 2600 - DOWN[0] * 20000] },
  houses,
  trees: Array.from({ length: 300 }, () => {
    const [a, r] = [random() * 6.283, 180 + random() ** 1.5 * 900]
    return [Math.sin(a) * r, Math.cos(a) * r, 4 + random() * 5, 2 + random() * 1.6] as const
  }),
  // the lane below the grounds, and the one that comes down from the hills
  streets: [[6, ...flat(oval([100, 900], 1000, 720, 228, 128, 14))], [6, ...flat(oval([-420, 60], 330, 420, 168, 92, 8))]],
  colour: '#667045',
}

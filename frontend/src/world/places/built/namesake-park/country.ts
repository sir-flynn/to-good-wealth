import { chance } from '../../kit/random'
import type { Country } from '../kind'

// Rough land that stands in for the east end of Glasgow: level by the park, rising to the north, with the hill of tombs in the north-east,
// the river in the south and blue hills beyond it. The blocks are ours and follow no map.

const random = chance(46)
type House = [x: number, z: number, wide: number, deep: number, high: number]
const houses: House[] = []
/** Tenements along streets that cross at right angles, each row broken by gaps, with courts behind them. */
for (let x = -1500; x <= 1500; x += 118) for (let z = -1300; z <= 1300; z += 92) {
  if (Math.hypot(x, z) < 235 || random() < 0.16) continue
  if (Math.hypot(x - 490, z + 442) < 210 || (x > 30 && x < 150 && z < 260) || (x > 60 && x < 420 && z < -470 && z > -760) || (z > 560 && z < 700) || (x > 120 && x < 460 && z < -120 && z > -430 && Math.abs(x + z * 1.11) < 110)) continue
  const inner = x < -250
  const high = inner ? 15 + random() * 11 : 11 + random() * 5
  const way = random()
  if (way < 0.55) houses.push([x, z - 30, 84 + random() * 12, 13, high], [x, z + 28, 70 + random() * 24, 13, high - random() * 3])
  else if (way < 0.85) houses.push([x - 40, z, 13, 64 + random() * 10, high], [x + 36, z + 4, 13, 50 + random() * 18, high])
  else houses.push([x, z, 52 + random() * 26, 34 + random() * 14, high * 0.8])
}

const hill = (wide: number, deep: number) => Array.from({ length: 24 }, (_, i) => [490 + Math.cos(i * 0.2618) * wide, -442 + Math.sin(i * 0.2618) * deep]).flat()
const box = (x0: number, z0: number, x1: number, z1: number) => [x0, z0, x1, z0, x1, z1, x0, z1]

export const country: Country = {
  height(x, z) {
    const tombs = Math.hypot((x - 490) / 170, (z + 442) / 150)
    const hill = 31 * Math.exp(-(tombs ** 4))
    const rise = z < -260 ? Math.min(40, (-z - 260) * 0.018) : 0
    const fall = z > 200 ? -Math.min(11, (z - 200) * 0.02) : 0
    const south = z > 3500 ? Math.min(170, (z - 3500) * 0.045) * (0.72 + 0.28 * Math.sin(x / 900) + 0.1 * Math.sin(x / 370)) : 0
    const north = z < -5200 ? Math.min(430, (-z - 5200) * 0.11) * (0.78 + 0.22 * Math.sin(x / 1400 + 1)) : 0
    return hill + rise + fall + south + north
  },
  houses,
  trees: Array.from({ length: 360 }, () => {
    const [a, r] = [random() * 6.283, 150 + random() * 800]
    return [Math.cos(a) * r, Math.sin(a) * r, 8 + random() * 6, 3 + random() * 1.6] as const
  }).filter(([x, z]) => Math.hypot(x - 490, z + 442) > 120),
  streets: [...Array.from({ length: 27 }, (_, i) => [9, -1559 + i * 118, -1300, -1559 + i * 118, 1300]), ...Array.from({ length: 15 }, (_, i) => [8, -1500, -1346 + i * 184, 1500, -1346 + i * 184])],
  areas: {
    park: [hill(175, 150), box(-150, -60, -60, 90), box(-60, -130, 60, -80)], paved: [box(-420, -330, -160, 180), box(-140, -400, 160, -150), box(-300, 110, 300, 420)], parking: [box(70, -330, 260, -170)],
  },
  water: [{ y: -9.5, rings: [box(-2500, 590, 2500, 670)] }],
  colour: '#6a6a52',
}

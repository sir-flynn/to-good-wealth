import { smooth } from '../../kit/noise'
import type { Country } from '../kind'
import { axesOf } from '../ground'
import { TURN } from './measures'

const { toBuilding } = axesOf(TURN)

/** Invented foothills: a bare ridge behind whoever arrives, a slope that falls away behind the house, and a very wide plain far below. */
export const country: Country = {
  height(x, z) {
    const [u, v] = toBuilding(x, z)
    const rise = v > 0 ? 0.05 * Math.min(v, 260) + (62 + 20 * Math.sin(u / 170 + 1) + 9 * Math.sin(u / 47)) * smooth(160, 760, v) : 0
    const falls = v < 0 ? -0.08 * Math.min(-v, 500) - 95 * smooth(350, 2600, -v) - 45 * smooth(2600, 6500, -v) : 0
    const washes = (4.5 * Math.sin(u / 58 + Math.sin(v / 130)) + 1.6 * Math.sin(u / 21 + v / 60)) * smooth(50, 240, Math.hypot(u, v)) * smooth(1900, 700, Math.abs(v))
    const sides = (58 * smooth(500, 2300, Math.abs(u)) + 14 * Math.sin(u / 140 + v / 300) * smooth(300, 900, Math.abs(u))) * smooth(-1900, -100, v)
    return rise + falls + washes + sides
  },
  colour: '#93806a',
}

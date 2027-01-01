import { smooth } from '../../kit/noise'
import type { Country } from '../kind'
import { axesOf } from '../ground'
import { TURN } from './measures'

const { toBuilding } = axesOf(TURN)

/** Invented high desert: a rocky hill behind the house, a wide valley that sinks away before it, and dry ranges on its far side. */
export const country: Country = {
  height(x, z) {
    const [u, v] = toBuilding(x, z)
    const far = Math.hypot(u, v)
    const hill = (50 + 9 * Math.sin(u / 61 + 1) + 6 * Math.sin(u / 27)) * smooth(-8, -215, v) * smooth(900, 260, Math.abs(u + 60))
    const sinks = -0.034 * Math.min(Math.max(v, 0), 900) - 34 * smooth(900, 3600, v)
    const ranges = smooth(4600, 7800, far) * (290 + 110 * Math.sin(u / 1500 + 0.6) + 70 * Math.sin(u / 610 + v / 900) + 40 * Math.sin(u / 290) + 90 * Math.abs(Math.sin(u / 340 + v / 800)) + 40 * Math.abs(Math.sin(u / 130 + v / 300))) * smooth(-2500, 1500, v)
    return hill + sinks + ranges - 0.075 * Math.max(-40, Math.min(60, u)) + Math.sin(u / 19) * Math.sin(v / 23) * 0.35 * smooth(10, 60, far)
  },
  colour: '#a8926f',
}

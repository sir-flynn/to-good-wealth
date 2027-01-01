import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import { flat, oval } from '../curves'
import type { Country } from '../kind'
import { inland, landAt } from './land'
import { ROW, SOUTH_SHORE } from './measures'

/** Metres inland of the coast as it runs on, north by north-east and to the west. */
const coast = (u: number, v: number) => Math.max(inland(u, v), Math.min(245 - 0.55 * u - v, (120 - 0.42 * (v + 257) - u) * 0.92, v < -257 || u < -300 ? 1e5 : -1e5))
const height = (u: number, v: number) => {
  const near = landAt(u, v)
  const d = coast(u, v)
  if (d <= 0) return near
  const from = Math.hypot(u, v)
  const [spine, fold] = [Math.sin(u / 310 + 1) * 50 + Math.sin(v / 270) * 45, Math.sin((u + v) / 120) * 18 + Math.sin((u - v) / 75) * 9]
  const far = Math.min(d * 0.55, 90 + 300 * smooth(250, 1300, from) * smooth(6000, 1800, from) + (spine + fold) * smooth(250, 700, from))
  return near + (far - near) * smooth(240, 420, from)
}
/** The sides of the harbour and the wooded ridge in the west. */
const random = chance(9)
/** The wood on the ridge behind the square, where the yacht looks. */
const trees = Array.from({ length: 420 }, (_, i) => {
  const [b, d] = i % 3 ? [285 + random() * 32, 325 + random() * 300] : [276 + random() * 84, 340 + random() * 620]
  const turn = b * Math.PI / 180
  return [Math.sin(turn) * d, -Math.cos(turn) * d, 10 + random() * 5, 9 + random() * 5] as const
})
export const country: Country = { height, sea: { y: 0, edge: flat([...oval(ROW.middle, 198, 198, 60, 0), ...oval(SOUTH_SHORE.at, 104, 104, 200, 140)]) }, trees, colour: '#3c4a2e' }

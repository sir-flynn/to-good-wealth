import { smooth } from '../../kit/noise'
import type { Country } from '../kind'
import { TURN } from './measures'

const RAD = Math.PI / 180
/** Down the slope and across it, for a spot east and south. The hill is made up: it rises behind, falls steeply in front, and a plain lies at its foot. */
function hill(x: number, z: number) {
  const [c, s] = [Math.cos(TURN * RAD), Math.sin(TURN * RAD)]
  const [u, v] = [x * c - z * s, x * s + z * c]
  const far = Math.hypot(u, v)
  const down = v < 0 ? 0 : v < 170 ? -v * 0.31 : -52.7 - 165 * smooth(170, 1500, v) ** 0.8
  const up = v > 0 ? 0 : 34 * smooth(0, 190, -v)
  // folds that run down to the plain, and ridges behind, one over another
  const fold = Math.sin(u / 88 + 0.5) * 17 * smooth(60, 260, Math.abs(u)) * (1 - smooth(500, 1500, v))
  const ridges = v > 300 ? 0 : (52 + 30 * Math.sin(u / 410 + 1) + 14 * Math.sin(u / 130)) * smooth(240, 620, far) * smooth(260, -260, v) + (78 + 36 * Math.sin(u / 760 + 2.2)) * smooth(900, 2300, -v) + 110 * smooth(3000, 7000, -v)
  const plain = smooth(900, 1700, far) * smooth(-500, 500, v) * -215
  const low = Math.min(down + up + fold, 1e9)
  return (low + ridges) * (1 - smooth(900, 1700, far) * smooth(-500, 500, v)) + plain + Math.sin(u / 37) * Math.sin(v / 41) * 1.4 * smooth(50, 120, far) * (1 - smooth(900, 1700, far))
}

export const country: Country = { height: hill, colour: '#6e6145' }

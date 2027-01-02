import { smooth } from '../../kit/noise'
import type { Country } from '../kind'
import { axesOf } from '../ground'
import { bearingOf, fromRock, rockHalf, TURN } from './measures'

const { toBuilding } = axesOf(TURN)
/** A value that changes evenly from one bearing to the next. */
const along = (b: number, at: readonly number[], of: readonly number[]) => {
  const i = Math.max(1, at.findIndex((each) => each >= b))
  return b >= at[at.length - 1] ? of[of.length - 1] : of[i - 1] + (of[i] - of[i - 1]) * smooth(at[i - 1], at[i], b)
}
const bump = (b: number, middle: number, wide: number) => Math.exp(-(((b - middle) / wide) ** 2))

/** Roughly how far off the shore lies: a harbour behind the breakwater, a headland with the casino, and a coast that runs away on both sides. */
const shore = (b: number) => 760 + 300 * bump(b, 281, 21) + 420 * smooth(262, 236, b) + 3000 * smooth(240, 205, b) + 900 * smooth(352, 385, b) + 2400 * smooth(385, 425, b) - 110 * bump(b, 322, 9)
const ridge = (b: number) => along(b, [225, 266, 285, 307, 330, 349, 400], [200, 540, 480, 590, 800, 1110, 620])
const away = (b: number) => along(b, [225, 266, 285, 307, 330, 349, 400], [3900, 2500, 2700, 3200, 3400, 4500, 5200])

/** A steep coast that climbs to limestone mountains from the west to the north-east, with open sea on every other side. */
export const country: Country = {
  height(x, z) {
    const [u, v] = toBuilding(x, z)
    const [b, r] = [bearingOf(u, v), Math.hypot(x, z)]
    const [a, out] = fromRock(u, v)
    if (Math.abs(out) < rockHalf(a) * 0.94) return 54
    if (b < 205) return -9
    if (b > 425) return -9
    const [from, to] = [shore(b), away(b)]
    if (r < from) return -9
    const t = (r - from) / (to - from)
    const crags = 1 + 0.055 * Math.sin(b * 1.1 + r / 340) + 0.04 * Math.sin(b * 1.7 - r / 410)
    const climb = t < 1 ? 0.52 * t + 0.48 * smooth(0, 1, t) : 1 - 0.35 * smooth(1, 2.2, t)
    return 3 + ridge(b) * smooth(426, 396, b) * smooth(204, 232, b) * climb * (1 + (crags - 1) * smooth(0.2, 0.9, t))
  },
  // the whole coast from the south-west to the north-east, as straight as this land needs
  sea: { y: 0, edge: Array.from({ length: 74 }, (_, i) => 204 + i * 3).flatMap((b) => [Math.sin(b * Math.PI / 180) * shore(b), -Math.cos(b * Math.PI / 180) * shore(b)]) },
  colour: '#59604a',
}

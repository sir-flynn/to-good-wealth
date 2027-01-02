import type { Work } from '../kind'
import { CHURCH, sunk } from './measures'
import { smooth } from '../../kit/noise'

// The river. It comes out of a ravine in the western slope, from behind a wooded fold of the land, runs down the middle of the valley, and
// lies lowest wherever that is cut across.

/** Where it leaves the ravine, and where it goes out of sight down the valley. */
const [MOUTH, END, STEP] = [700, -1160, 40]
/** Its way up the ravine from there: how far west and south, and metres above the mouth. */
const RAVINE = [[-16, 742, 1], [-52, 784, 3], [-106, 812, 6], [-170, 826, 10], [-236, 850, 15]] as const
/** The folds that hide it, over the mouth: how far west, where, how high and how broad. */
const FOLDS = [[-112, 736, 38, 52], [-205, 748, 46, 62], [-52, 876, 20, 60]] as const
/** Half as wide as the water, and as far as its banks reach. */
export const [WATER, BANKS] = [7, 27]

export interface Course {
  /** From the ravine down the valley. */
  spots: [u: number, v: number, level: number][]
  /** Metres from its middle, and how high the water stands there. */
  near(u: number, v: number): [far: number, level: number]
  /** How much higher the folds lie than the land of the map. */
  fold(u: number, v: number): number
}

function find(at: Work['at']): Course {
  const land = (u: number, v: number) => at(u, v) + sunk(u, v)
  /** The lowest spot across the valley, near where it was a step before. */
  const lowest = (v: number, before: number, reach: number) => {
    let [least, best] = [Infinity, before]
    for (let u = before - reach; u <= before + reach; u += 6) {
      const y = land(u, v) + Math.abs(u - before) * 0.006
      if (y < least) [least, best] = [y, u]
    }
    return best
  }
  const middle = Math.round(CHURCH[1] / STEP) * STEP
  const here = lowest(middle, CHURCH[0] - 20, 150)
  const found: [number, number][] = [[here, middle]]
  for (let [v, last] = [middle + STEP, here]; v <= MOUTH; v += STEP) found.unshift([last = lowest(v, last, 28), v])
  for (let [v, last] = [middle - STEP, here]; v >= END; v -= STEP) found.push([last = lowest(v, last, 28), v])
  const soft = found.map(([, v], i) => {
    const some = found.slice(Math.max(0, i - 3), i + 4)
    return [some.reduce((sum, [u]) => sum + u, 0) / some.length, v] as const
  })
  const mouth = soft[0]
  const floor = land(...mouth) - 1.9
  const spots: [number, number, number][] = [...RAVINE.map(([u, v, up]): [number, number, number] => [mouth[0] + u, v, floor + up]).reverse()]
  let level = floor
  for (const [u, v] of soft) spots.push([u, v, level = Math.min(level, land(u, v) - 1.9)])
  return {
    spots,
    near(u, v) {
      let [best, high] = [Infinity, 0]
      for (let i = 1; i < spots.length; i++) {
        const [[au, av, ay], [bu, bv, by]] = [spots[i - 1], spots[i]]
        if (Math.min(Math.abs(u - au), Math.abs(u - bu)) > 420 || v < Math.min(av, bv) - 220 || v > Math.max(av, bv) + 220) continue
        const [p, q] = [bu - au, bv - av]
        const t = Math.min(1, Math.max(0, ((u - au) * p + (v - av) * q) / (p * p + q * q)))
        const far = Math.hypot(u - au - p * t, v - av - q * t)
        if (far < best) [best, high] = [far, ay + (by - ay) * t]
      }
      return [best, high]
    },
    fold: (u, v) => FOLDS.reduce((sum, [a, b, high, broad]) => sum + high * Math.exp(-(((u - mouth[0] - a) / broad) ** 2) - ((v - b) / (broad * 0.72)) ** 2), 0) * smooth(560, 640, v),
  }
}

const known = new WeakMap<Work['at'], Course>()
/** Where it runs over this land. */
export function courseOf(at: Work['at']): Course {
  let course = known.get(at)
  if (!course) known.set(at, course = find(at))
  return course
}

/** The land at a spot with the river's bed, its ravine and the folds in it. */
export function withRiver(at: Work['at'], u: number, v: number, y: number): number {
  if (v < END - 200 || v > MOUTH + 420 || Math.abs(u - CHURCH[0]) > 620) return y
  const { near, fold } = courseOf(at)
  const [far, level] = near(u, v)
  if (far > 300) return y + fold(u, v)
  // steep sides where it has cut into the slope, and a bed that our own banks lie in
  const side = level + 2.6 + Math.max(0, far - 20) * 0.95
  return far < BANKS - 6 ? Math.min(level - 2, y) : Math.min(y + fold(u, v), side)
}

import { Vector3 } from 'three'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { lumpyFoliage } from '../../kit/plants/lumpy'
import { tube } from '../../kit/shapes/tube'
import { turned } from '../../kit/turned/crisp'
import { heartwood, moss, mossDeep, needle, needlePale, spruceBark } from './finishes'

/** A fallen giant feeding the next generation: a mossed trunk with a row of seedlings along its back, their roots straddling it. */
export function nurseLog(s: Sculptor, from: Vector3, to: Vector3, radius: number, high: boolean, random: Random): void {
  const middle = from.clone().lerp(to, 0.5)
  const log = tube(s, [[from.x, from.y, from.z, radius], [middle.x, middle.y - radius * 0.1, middle.z, radius * 0.92], [to.x, to.y, to.z, radius * 0.72]], high ? 10 : 5, high ? 12 : 7, spruceBark)
  // the broken end shows its rings
  const away = from.clone().sub(to).normalize()
  for (let i = 0; i < 2; i++) {
    const at = from.clone().addScaledVector(away, 0.002 + i * 0.003)
    tube(s, [[at.x, at.y, at.z, radius * (0.9 - i * 0.4)], [at.x + away.x * radius * 0.4, at.y, at.z + away.z * radius * 0.4, radius * (0.8 - i * 0.4)]], 1, high ? 12 : 7, i ? mossDeep : heartwood)
  }
  const cushions = high ? 9 : 3
  for (let i = 0; i < cushions; i++) {
    const at = log.at((i + 0.6) / cushions, 0.25 + (random() - 0.5) * 0.2, -radius * 0.3)
    lumpyFoliage(s, at, new Vector3(radius * 0.95, radius * 0.5, radius * 0.95), false, 0, i % 2 ? moss : mossDeep, random)
  }
  const seedlings = high ? 7 : 3
  for (let i = 0; i < seedlings; i++) {
    const foot = log.at((i + 0.7) / (seedlings + 0.4), 0.25, 0)
    const tall = radius * (2 + 1.6 * random())
    for (const around of [0.02, 0.48]) {
      const [down, knee] = [log.at((i + 0.7) / (seedlings + 0.4), around, 0.006), log.at((i + 0.7) / (seedlings + 0.4), around < 0.25 ? 0.13 : 0.37, 0.006)]
      tube(s, [[foot.x, foot.y + 0.01, foot.z, 0.006], [knee.x, knee.y, knee.z, 0.006], [down.x, down.y, down.z, 0.004]], high ? 4 : 2, 4, spruceBark)
    }
    turned(s, [[0.006, 0], [0.004, tall * 0.25], [tall * 0.2, tall * 0.26], [tall * 0.1, tall * 0.5], [tall * 0.15, tall * 0.5], [tall * 0.06, tall * 0.76], [tall * 0.1, tall * 0.76], [0, tall * 1.1]],
      high ? 8 : 5, i % 2 ? needle : needlePale, { matrix: place(foot.x, foot.y, foot.z) })
  }
}

import { seeded } from '../../src/scene/board/noise'
import { cached, paint, type Shade } from './field'
import { tilingNoise } from './noise'

const PLUM: Shade = [1, 1.28, 0.94]

/** 1 along the winding lines where a noise crosses its middle, 0 away from them. */
const crease = (noise: number, sharpness: number) => (1 - Math.abs(2 * noise - 1)) ** sharpness

/** Polished marble: cloudy, with a few broad veins and finer ones branching between them. */
export function marble(size: number) {
  const random = seeded(7)
  const cloud = tilingNoise(6, random)
  const swirl = tilingNoise(4, random)
  const ripple = tilingNoise(23, random)
  const broad = tilingNoise(5, random)
  const thin = tilingNoise(11, random)
  const patch = tilingNoise(3, random)
  const grain = tilingNoise(200, random)
  const veins = cached(size, (x, y) => {
    const wx = x + (swirl(x, y) - 0.5) * 0.34 + (ripple(x, y) - 0.5) * 0.022
    const wy = y + (swirl(y, x) - 0.5) * 0.34 + (ripple(y, x) - 0.5) * 0.022
    const strength = 0.1 + 0.9 * patch(x, y)
    return Math.min(1, crease(broad(wx, wy), 26) * strength + crease(thin(wx, wy), 34) * 0.45 * (1 - 0.6 * strength))
  })
  return {
    'marble': paint(size, (x, y) =>
      0.8 + cloud(x, y) * 0.13 + ripple(x, y) * 0.05 + (grain(x, y) - 0.5) * 0.03 - veins(x, y) * 0.3, PLUM),
    'marble-rough': paint(size / 2, (x, y) => 0.7 + cloud(x, y) * 0.16 + veins(x, y) * 0.14),
  }
}

/** Honed limestone: faint beds, a fine speckle of shell, and small open pits. */
export function limestone(size: number) {
  const random = seeded(19)
  const cloud = tilingNoise(7, random)
  const beds = tilingNoise(6, random, 26)
  const mottle = cached(size, tilingNoise(44, random))
  const shell = tilingNoise(170, random)
  const grain = cached(size, tilingNoise(256, random))
  const pits = tilingNoise(190, random)
  const cluster = tilingNoise(9, random)
  const pit = cached(size, (x, y) => Math.min(1, Math.max(0, (pits(x, y) + cluster(x, y) * 0.3 - 0.99) * 9)))
  const fleck = (x: number, y: number) => Math.max(0, shell(x, y) - 0.76) * 0.4
  return {
    'limestone': paint(size, (x, y) =>
      0.73 + cloud(x, y) * 0.13 + beds(x, y) * 0.07 + mottle(x, y) * 0.07 + (grain(x, y) - 0.5) * 0.08
      + fleck(x, y) - pit(x, y) * 0.15, PLUM),
    'limestone-rough': paint(size / 2, (x, y) => 0.8 + mottle(x, y) * 0.12 + pit(x, y) * 0.08),
    'limestone-bump': paint(size, (x, y) => 0.62 + (grain(x, y) - 0.5) * 0.36 + (mottle(x, y) - 0.5) * 0.24 - pit(x, y) * 0.4),
  }
}

import { chance } from '../../kit/random'
import { rect } from '../curves'
import { axesOf } from '../ground'
import type { Country } from '../kind'
import { lie, OURS, SEA, TURN } from './measures'

const { toBuilding, toMap } = axesOf(TURN)
const random = chance(1778)
const ramp = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)))

/** The cliff in the east, the town and the harbour at its foot, the west bank, and the open sea in the north. */
function height(x: number, z: number) {
  const [u, v] = toBuilding(x, z)
  const north = ramp(-u, 300, 420)
  const east = v < -20 ? 3.4 + 33 * ramp(-v, 20, 150) + 13 * ramp(-v, 150, 300) : lie(0, v)
  const bank = v > 205 ? -6.5 + 38 * ramp(v, 215, 360) + 10 * ramp(v, 360, 700) : v > 60 ? -14 : east
  const land = bank + Math.sin(x / 60) * 0.5
  const shore = v < -60 || v > 260 ? ramp(-u, 330 + 60 * ramp(-v, 60, 300), 352 + 60 * ramp(-v, 60, 300)) : north // cliffs on either side of the mouth
  return land + (-16 - land) * shore
}

/** Houses in rows along the slopes, as the true ones stand, but none of them a true one. */
function rows(): [number, number, number, number, number][] {
  const all: [number, number, number, number, number][] = []
  const line = (v: number, from: number, to: number, high: number, sway = 0) => {
    for (let u = from; u < to;) {
      const wide = 5.5 + random() * 4
      const [x, z] = toMap(u + wide / 2, v + Math.sin(u / 60) * sway + random())
      const inside = Math.abs(u) < OURS.u + 4.5 && v > OURS.v0 - 4 && v < OURS.v1 + 6
      if (!inside && random() > 0.05) all.push([x, z, 6.5 + random() * 3, wide, high + random() ** 2 * 5 - 1])
      u += wide + (random() < 0.12 ? 4 : 0.2)
    }
  }
  for (const v of [-34, -47, -61, -76]) line(v, -190, 170, 7.5, 3)
  for (const v of [-18, 2, 16, 32, 46, 54]) line(v, -250, 210, 8, 2)
  for (const v of [232, 246, 262, 280, 300, 322, 346]) line(v, -240, 260, 8.5, 7)
  return all
}

export const country: Country = {
  height,
  sea: { y: SEA, edge: [-40, -330, 90, -336] },
  houses: rows(),
  trees: Array.from({ length: 50 }, () => {
    const [x, z] = toMap(-150 + random() * 330, -90 - random() * 60)
    return [x, z, 4 + random() * 4, 2 + random()] as const
  }),
  streets: [[...toMap(-240, -8), ...toMap(230, -8)], [...toMap(-240, 23), ...toMap(210, 23)], [...toMap(-230, 222), ...toMap(260, 222)]].map((line) => [5, ...line]),
  areas: { park: [rect(-60, -260, 60, 60)].map((ring) => ring.flatMap(([a, b]) => toMap(a, b - 110))) },
  colour: '#66754a',
}

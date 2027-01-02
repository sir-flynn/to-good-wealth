import { axesOf } from '../ground'
import type { Country } from '../kind'
import { inside } from '../../plain/level'
import { chance } from '../../kit/random'
import type { Spot } from '../../kit/building/Faces'
import { harbour, HARBOUR, QUAY, QUAYS, road, SEA, SECOND, TURN } from './measures'

const { toMap, toBuilding } = axesOf(TURN)
const bearing = (degrees: number, far: number): Spot => {
  const a = (62 - degrees) * Math.PI / 180
  return [Math.sin(a) * far, 7 + Math.cos(a) * far]
}
/** The edge of the sea: the far side of the bay as one wide curve, the harbour, the quay of the second block, and a beach that bends out to a low cape. Land is on its left. */
const { u0, v0, v1 } = SECOND
const SHORE: Spot[] = [
  ...Array.from({ length: 6 }, (_, i): Spot => bearing(222 + i * 7, 15000 / (1 + i * i * 0.5))), bearing(250, 620),
  harbour(HARBOUR.long + 6, HARBOUR.wide + 60), harbour(HARBOUR.long, HARBOUR.wide), harbour(HARBOUR.long, 0), harbour(0, 0), ...QUAYS,
  [u0 - 5, v0 - 14], [u0 - 8, v1 + 2], [u0 + 62, v1 + 2],
  ...Array.from({ length: 12 }, (_, i): Spot => road(150 + i * 260, -84 - 1300 * Math.sin(Math.max(0, i - 4) / 7 * Math.PI))), road(15000, 2600), road(15000, 15000),
]
const LAND = [...SHORE, bearing(0, 21000), bearing(290, 24000)].flatMap(([u, v]) => toMap(u, v))
const [TOWN, ISLE] = [bearing(266, 600), bearing(145, 4200)]

function height(x: number, z: number): number {
  const [u, v] = toBuilding(x, z)
  const isle = Math.hypot((u - ISLE[0]) / 1500, (v - ISLE[1]) / 480)
  if (isle < 1) return SEA + 3 + 12 * (1 - isle)
  if (!inside(LAND, x, z)) return -99
  const far = Math.hypot(u, v)
  const rough = Math.sin(x / 410) * Math.cos(z / 530) * 0.5 + Math.sin(x / 170 + z / 260) * 0.25 + 0.6
  const hills = 210 * Math.min(1, Math.max(0, (far - 700) / 2600)) * rough * (z < 300 ? 1 : 0.25)
  const red = x < -5000 ? 620 * Math.min(1, (-x - 5000) / 3500) * (0.45 + 0.55 * Math.abs(Math.sin(x / 1300 + z / 2100) * Math.cos(z / 900))) : 0
  const old = 58 * Math.exp(-(((u - TOWN[0]) ** 2 + (v - TOWN[1]) ** 2) / 105 ** 2))
  const quay = v < -112 || (u > 62 && v < -66) ? QUAY : 0
  return Math.max(quay, 0) + quay + hills + red + old + (far > 260 && !quay ? Math.min(6, (far - 260) / 60) : 0)
}

const townSpot = (a: number, r: number): Spot => [TOWN[0] + Math.sin(a) * r, TOWN[1] + Math.cos(a) * r]
const random = chance(1946)
/** Blocks in rows over the road and up the slope, and the old town on its hill. */
const houses = [
  ...Array.from({ length: 150 }, (_, i) => {
    const [row, n] = [Math.floor(i / 25), i % 25 - 9]
    const [x, z] = toMap(...road(n * 42 + random() * 8 + (row % 2) * 16, 158 + row * 52))
    return [x, z, 28 + random() * 9, 24 + random() * 10, (row ? 12 : 17) + random() * 9] as const
  }),
  ...Array.from({ length: 30 }, (_, i) => {
    const [x, z] = toMap(...road(170 + i * 44, 92 + random() * 6))
    return [x, z, 32, 26, 20 + random() * 8] as const
  }),
  // the old town climbs its hill in rings of narrow houses, each row over the roofs of the last
  ...Array.from({ length: 7 }, (_, row) => {
    const r = 30 + row * 21
    return Array.from({ length: Math.floor(r * 6.28 / 13.5) }, (_, i) => {
      const a = i * 13.5 / r + row * 0.4
      const [x, z] = toMap(TOWN[0] + Math.sin(a) * r, TOWN[1] + Math.cos(a) * r)
      return [x + random() * 2, z + random() * 2, 9 + random() * 4, 9 + random() * 4, 8.5 + random() * 5.5] as const
    }).filter(() => random() > 0.14)
  }).flat(),
  // along the shore behind the harbour, and villas up the hills, thinner the higher they stand
  ...Array.from({ length: 64 }, (_, i) => {
    const [u, v] = harbour(20 + (i % 16) * 17, -34 - Math.floor(i / 16) * 27)
    const [x, z] = toMap(u, v)
    return [x, z, 13 + random() * 3, 13 + random() * 5, 13 + random() * 7] as const
  }),
  ...Array.from({ length: 210 }, () => {
    const [x, z] = toMap(...bearing(262 + random() * 130, 760 + random() ** 1.7 * 1500))
    return [x, z, 11 + random() * 12, 10 + random() * 7, 7 + random() * 8] as const
  }),
].filter(([x, z]) => height(x, z) > -3)

/** Cannes drawn by hand: a flat shore that faces south, a harbour behind the Palais, hills inland and red ones over the bay. */
export const country: Country = {
  height,
  sea: { y: SEA, edge: SHORE.flatMap(([u, v]) => toMap(u, v)) },
  houses,
  trees: Array.from({ length: 560 }, (_, i) => {
    const [x, z] = i % 4 === 1 ? toMap(...bearing(255 + random() * 130, 690 + random() * 1100)) : i % 4 === 2 ? toMap(...townSpot(random() * 6.28, 26 + random() * 150)) : i % 4 ? toMap(...road((random() - 0.35) * 2400, 300 + random() * 1900)) : toMap(ISLE[0] + (random() - 0.5) * 2200, ISLE[1] + (random() - 0.5) * 650)
    return [x, z, 7 + random() * 7, 3 + random() * 2] as const
  }).filter(([x, z]) => height(x, z) > -3),
  streets: [[12, ...toMap(...road(-600, 140)), ...toMap(...road(900, 140))], [18, ...toMap(...road(112, 56)), ...toMap(...road(1400, 60))], [14, ...toMap(...road(-100, 56)), ...toMap(...road(-330, 70))]],
  areas: { beach: [[...road(100, -46), ...road(1500, -46), ...road(1500, -110), ...road(100, -110)]].map(([...ring]) => ring.flatMap((_, i) => (i % 2 ? [] : toMap(ring[i], ring[i + 1])))) },
  colour: '#7f8258',
}

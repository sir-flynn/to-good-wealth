import { chance } from '../../kit/random'
import { flat } from '../curves'
import type { Country } from '../kind'

const random = chance(1754)
const SEA = -7.5
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t))

/** How far south the land begins at so many metres east: a long beach towards the north-west, a sea wall, and cliffs that turn south. */
function shore(x: number) {
  const along = x + 97
  return along < 0 ? -150 + Math.max(along, -1500) * 1.72 : -150 + 0.22 * along + 0.00013 * Math.min(along, 1800) ** 2
}
/** So many spots along it, from the east to the west, and a further line beside it. */
const along = (from: number, to: number, by = 0) => Array.from({ length: 41 }, (_, i) => from + (to - from) * i / 40).map((x): [number, number] => [x, shore(x) + by])

function height(x: number, z: number) {
  const inland = (z - shore(x)) / Math.hypot(1, shore(x + 1) - shore(x))
  const course = -2 + Math.max(x, -700) / 160
  const town = mix(0.2 + Math.max(0, x) / 34, 9, (z - 90) / 600)
  let y = mix(course, town, (x + 34) / 30)
  y = mix(y, Math.min(0, -0.1 + x / 90), (z - 66) / 16) // the lane
  y = mix(y, town, (z - 96) / 60)
  if (z > 800) y += (z - 800) / 60
  const wall = mix(0.05, 0.6, (x + 60) / 130) // the beach is flat and the cliffs are steep
  return Math.min(y, SEA + inland * wall)
}

/** Houses in rows along the town's streets, which run west to east, with gardens between the rows. */
const houses = [126, 158, 212, 246, 304, 340, 402, 440].flatMap((z, row) => {
  const all: [number, number, number, number, number][] = []
  for (let x = -190 + row * 14; x < 620;) {
    const wide = 11 + random() * 12
    if (random() > 0.12) all.push([x + wide / 2, z + random() * 3, wide, 11 + random() * 3, 8.5 + random() * 5])
    x += wide + (random() < 0.3 ? 5 + random() * 9 : 0.1)
  }
  return all
})

export const country: Country = {
  height, houses,
  sea: { y: SEA, edge: flat([[30_000, shore(30_000)], ...along(1900, -1700), [-30_000, shore(-30_000)]]) },
  trees: Array.from({ length: 300 }, () => {
    const row = [184, 275, 372, 480][Math.floor(random() * 4)]
    return [-170 + random() * 800, row + random() * 16, 7 + random() * 7, 3 + random() * 2] as const
  }),
  streets: [[7, -240, 141, 700, 143], [8, -220, 229, 700, 229], [7, -180, 322, 700, 322], [7, -160, 421, 700, 421], [7, -1.5, 86, -1.5, 560], [7, 150, 100, 150, 560], [7, 330, 110, 330, 560]],
  areas: { sand: [flat([...along(-97, -1500), ...along(-1500, -97, 70)])] },
  colour: '#8a8f5c',
}

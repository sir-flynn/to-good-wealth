import { chance } from '../../kit/random'
import type { Country } from '../kind'
import { mix, smooth } from '../../kit/noise'

// A shoulder on the east side of a deep valley, as the brief tells of it: the land falls to the west and the north, the valley runs from
// south-south-west to north-north-east and opens towards the mountain in the south-west. Drawn by hand, and no map.

const RAD = Math.PI / 180
const along = (x: number, z: number, bearing: number) => x * Math.sin(bearing * RAD) - z * Math.cos(bearing * RAD)
const softest = (a: number, b: number, soft: number) => Math.max(a, b) + Math.max(0, soft - Math.abs(a - b)) ** 2 / soft / 4

function height(x: number, z: number): number {
  const [down, up] = [along(x, z, 285), along(x, z, 200)]
  const bearing = (Math.atan2(x, -z) / RAD + 360) % 360
  const open = smooth(206, 226, bearing) * (1 - smooth(246, 300, bearing))
  const far = Math.hypot(x, z)
  const floor = -134 + Math.max(0, up - 620) * 0.2 + Math.min(0, up) * 0.035
  const ours = -down * 0.44 + Math.max(0, -down - 1700) * -0.16
  const theirs = Math.min((down - 960) * 0.72, 700 + (down - 960) * 0.16)
  const alp = Math.min(floor, 820) - open * Math.max(0, far - 5600) * 0.1
  return softest(softest(alp, ours, 50), mix(theirs, Math.min(theirs, alp - 60), open), 60) - 7 * Math.exp(-(((down - 655 - Math.sin(up / 210) * 22) / 13) ** 2)) + Math.sin(x / 90) * Math.cos(z / 70) * Math.min(6, far / 60)
}

const random = chance(1865)
/** Houses on both sides of the river, closest in the middle. */
const houses = Array.from({ length: 620 }, () => {
  const [up, down] = [-420 + (random() + random()) * 520, 300 + random() * 560]
  const [s, c] = [Math.sin(285 * RAD), Math.cos(285 * RAD)]
  const [x, z] = [down * s + up * Math.sin(200 * RAD), -down * c - up * Math.cos(200 * RAD)]
  return [x, z, 9 + random() * 6, 9 + random() * 7, random() < 0.16 ? 13 + random() * 3 : 7 + random() * 3.5] as const
}).filter(([x, z], i, all) => Math.abs(along(x, z, 285) - 655) > 24 && !all.slice(0, i).some(([p, q]) => Math.hypot(p - x, q - z) < 20))

export const country: Country = {
  height, houses,
  trees: Array.from({ length: 260 }, () => {
    const [r, a] = [90 + random() * 500, (70 + random() * 150) * RAD]
    return [Math.sin(a) * r, -Math.cos(a) * r, 12 + random() * 9, 2.6 + random()] as const
  }),
  colour: '#5d6a3c',
}

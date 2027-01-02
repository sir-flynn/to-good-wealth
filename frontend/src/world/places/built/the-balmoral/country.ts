import { chance } from '../../kit/random'
import { flat, rect } from '../curves'
import type { Country } from '../kind'
import { smooth } from '../../kit/noise'
import { CALTON, TURN } from './measures'

const [C, S] = [Math.cos(TURN * Math.PI / 180), Math.sin(TURN * Math.PI / 180)]
const toMap = (u: number, v: number) => [u * C + v * S, v * C - u * S] as const
const random = chance(1902)
const hill = (u: number, v: number, wide: number, deep: number) => Math.exp(-((u / wide) ** 2) - (v / deep) ** 2)
const HILL = CALTON.temple

/** A level street, a valley south of it, the long ridge of the old town beyond, which climbs to the castle in the west, a flat-topped hill at the street's end, and hills far off. */
function height(x: number, z: number) {
  const [u, v] = [x * C - z * S, x * S + z * C]
  const valley = -13 * smooth(-26, 42, v) * (1 - smooth(140, 210, v)) * (1 - 0.6 * smooth(200, 600, u))
  const ridge = smooth(140, 320, v) * (1 - 0.75 * smooth(370, 620, v)) * (4 + 46 * smooth(500, -560, u)) * (1 - smooth(-900, -1100, u))
  const seat = 178 * hill(u - 1400, v - 1400, 330, 420) + 92 * hill(u - 980, v - 1290, 190, 430) * smooth(780, 860, u + (v - 1200) * 0.1)
  const end = Math.hypot((u - HILL[0]) / 1.25, v - HILL[1])
  const far = 120 * hill(u + 5200, v + 300, 900, 1600) + 330 * smooth(5000, 9500, v - u * 0.25) + 60 * smooth(-1500, -4200, u) * (0.5 + 0.5 * Math.sin(u * 0.0021 + v * 0.0013))
  return valley + ridge + 35 * smooth(128, 62, end) + seat + far - 30 * smooth(-90, -1900, v)
}

/** Houses in rows round blocks with gardens in them, as the new town was laid out, and long terraces further off. */
type House = readonly [x: number, z: number, wide: number, deep: number, high: number]
const houses: House[] = []
const put = (x: number, z: number, wide: number, deep: number, high: number) => {
  const [u, v] = [x * C - z * S, x * S + z * C]
  if (v > -104 && v < 158 && u > -200 && u < 108) return
  if (v > -112 && v < 14 && u > 90 && u < 330) return
  if (u > -700 && u < -140 && v > -40 && v < 175) return // the gardens
  if (Math.hypot(u + 752, v - 274) < 215 || Math.hypot((u - HILL[0]) / 1.25, v - HILL[1]) < 138) return
  if (Math.hypot(u - 1300, v - 1350) < 760) return
  houses.push([x, z, wide, deep, high])
}
for (let row = 0; row < 6; row++) for (let block = 0; block < 13; block++) { // north of the street
  const [x0, z0] = [360 - block * 118, -150 - row * 92]
  const high = 14 + random() * 4
  for (const z of [z0, z0 + 46]) for (let i = 0; i < 3; i++) put(x0 + 17 + i * 33, z, 33, 13, high + random() * 2.5)
}
for (let row = 0; row < 6; row++) for (let i = 0; i < 46; i++) if (i % 9) put(620 - i * 25, 318 + row * 36 + (i > 30 ? 20 : 0), 24, 13, 13 + random() * 10) // the high street and the streets south of it
for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) put(150 + i * 27, 36 + row * 42, 26, 13, 12 + random() * 6) // east of the bridge
for (let i = 0; i < 62; i++) if (i % 8) { // the rest of the long street, over against the gardens
  const [x, z] = toMap(-206 - i * 15, -66)
  houses.push([x, z, 14.9, 15, 15 + random() * 8])
}
for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) put(168 + i * 56, 58 + row * 42, 13, 25, 11 + random() * 6)
for (let i = 0; i < 280; i++) { // terraces out to where the haze takes them, most of them to the west
  const [a, far] = [i % 3 ? -1.5 + (random() - 0.5) * 1.5 : random() * 6.3, 820 + random() ** 1.5 * 2600]
  const along = random() < 0.65
  put(Math.sin(a) * far, Math.cos(a) * far, along ? 60 + random() * 50 : 13, along ? 13 : 50 + random() * 40, 9 + random() * 7)
}

const trees: (readonly [x: number, z: number, high: number, wide: number])[] = []
const grow = (u: number, v: number, high: number) => trees.push([...toMap(u, v), high, high * (0.36 + random() * 0.08)])
for (let i = 0; i < 170; i++) { // the gardens: most along their paths, and thick below the castle
  const [u, v] = [-210 - random() * 460, i % 3 ? -16 + random() * 34 : 30 + random() * 130]
  if (Math.hypot(u + 239, v + 17) > 26 && Math.hypot(u + 752, v - 274) > 180) grow(u, v, 9 + random() * 8)
}
for (let i = 0; i < 90; i++) { // the slopes of the hill, its top left bare
  const [a, r] = [random() * 6.3, 84 + random() * 46]
  const [u, v] = [HILL[0] + Math.sin(a) * r * 1.25, HILL[1] + Math.cos(a) * r]
  if (!(u < 345 && v > -62 && v < -22)) grow(u, v, 6 + random() * 6)
}
for (let i = 0; i < 50; i++) grow(112 + random() * 330, 22 + random() * 130, 6 + random() * 6) // yards east of the bridge
for (let i = 0; i < 90; i++) grow(-335 - random() * 250, 140 + random() * 125, 8 + random() * 7) // the slope between the old town and the castle
for (let i = 0; i < 220; i++) { // gardens in the blocks, and woods far off
  const [a, far] = [i % 3 ? -1.5 + (random() - 0.5) * 1.5 : random() * 6.3, 380 + random() ** 1.3 * 2300]
  trees.push([Math.sin(a) * far, Math.cos(a) * far, 8 + random() * 8, 4 + random() * 2.5])
}

const town = (u0: number, v0: number, u1: number, v1: number) => rect(u0, v0, u1, v1).flatMap(([u, v]) => toMap(u, v))
export const country: Country = {
  height, houses, trees,
  streets: [
    [18, ...toMap(-1500, -43), ...toMap(300, -43), ...toMap(352, -14), ...toMap(420, 62), ...toMap(560, 92), ...toMap(800, 80)], [14, ...toMap(-104, -52), ...toMap(-104, -420)], [14, ...toMap(-132, -34), ...toMap(-132, 190)],
    ...Array.from({ length: 8 }, (_, i) => [11, -1180, -173 - i * 92 + 46, 480, -173 - i * 92 + 46]), ...Array.from({ length: 14 }, (_, i) => [11, 476 - i * 118, -90, 476 - i * 118, -780]),
    ...Array.from({ length: 6 }, (_, i) => [9, -560, 300 + i * 36, 640, 300 + i * 36]),
  ],
  areas: {
    park: [town(-700, -24, -150, 150), town(-600, 140, -336, 262), flat(rect(380, -170, 640, 90)), town(900, 900, 1900, 1900)],
    paved: [town(-334, 160, 660, 500), town(110, 14, 520, 158), town(-1300, -760, 330, -62)],
  },
  colour: '#68704f',
}

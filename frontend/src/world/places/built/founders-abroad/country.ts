import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import type { Country } from '../kind'
import { flat, rect } from '../curves'

// Invented hills in the manner of Kigali: a ridge with the town on it, which falls away on both sides into green valleys, a dark mountain in the
// south-west, and hill upon hill round the horizon. Drawn from nothing but the brief.

const random = chance(250)
/** Hills far off: where, how high above the valley, how long and how wide, and which way they lie. */
const HILLS = Array.from({ length: 34 }, (_, i) => {
  const a = i / 34 * Math.PI * 2 * 3.03 + random() * 0.3
  const away = 3300 + (i % 3) * 2100 + random() * 1300
  return { x: Math.sin(a) * away, z: -Math.cos(a) * away, high: 190 + random() * 110 + (i % 3) * 65, long: 900 + random() * 1300, wide: 420 + random() * 330, turn: random() * Math.PI }
}).concat([{ x: -2210, z: 1550, high: 400, long: 1250, wide: 780, turn: 0.9 }, { x: 150, z: -2300, high: 150, long: 1100, wide: 700, turn: 1.4 }])

function height(x: number, z: number) {
  // on the ridge itself: 2 up to the east, and down to the west and north-west
  const west = x < 0 ? -2.4 * (1 - Math.exp(x / 14)) + x * 0.055 : 2.2 * (1 - Math.exp(-x / 24))
  const near = west - 0.085 * Math.max(0, Math.min(-x, -z)) * smooth(0, 60, -x)
  // the ridge runs north and south, and is gone two kilometres off
  const slope = -118 * smooth(90, 1150, -x) - 108 * smooth(330, 1500, x) - 95 * smooth(700, 2000, Math.abs(z + 300))
  const ridge = Math.max(-122, near * smooth(1500, 300, Math.hypot(x, z)) + slope)
  let hills = 0
  for (const each of HILLS) {
    const [dx, dz, c, s] = [x - each.x, z - each.z, Math.cos(each.turn), Math.sin(each.turn)]
    const far = ((dx * c + dz * s) / each.long) ** 2 + ((dz * c - dx * s) / each.wide) ** 2
    if (far < 8) hills = Math.max(hills, each.high * Math.exp(-far) * (1 + 0.1 * Math.sin(dx / 210 + each.turn * 5) * Math.sin(dz / 260)))
  }
  return Math.max(ridge, -122 + hills) + (Math.hypot(x, z) > 900 ? Math.sin(x / 330) * Math.sin(z / 410) * 5 : 0)
}

/** What the school and the blocks beside it cover. */
const taken = (x: number, z: number) => (x > -58 && x < 44 && Math.abs(z + x * 0.14) < 54) || (x > 20 && x < 150 && z > -112 && z < 75) || (Math.abs(x - 24) < 9) || Math.hypot(x - 255, z + 320) < 110 || Math.hypot(x - 40, z + 110) < 34
const LANES = [-76, -122, -160, -240, -330, -430, -560]

/** Small houses in rows along their lanes down the slope, and larger ones with them on the ridge. */
type House = readonly [x: number, z: number, wide: number, deep: number, high: number]
const slope = LANES.flatMap((lane) => [-1, 1].flatMap((side) => Array.from({ length: 74 }, (_, i): House => [lane + side * (8.5 + random() * 3), -540 + i * 14.6 + random() * 3, 7 + random() * 5, 7 + random() * 4.5, 3 + random() * 1.8])))
const ridge = Array.from({ length: 2600 }, (): House => {
  const [a, far] = [random() * Math.PI * 2, 80 + Math.sqrt(random()) * 800]
  const small = random() < 0.7
  return [Math.sin(a) * far, Math.round(-Math.cos(a) * far / 17) * 17, small ? 8 + random() * 5 : 14 + random() * 12, small ? 7 + random() * 4 : 11 + random() * 6, small ? 3 + random() * 2 : 6 + random() * 9]
}).filter(([x]) => x > -66)
const houses = [...ridge, ...slope.filter(() => random() < 0.84)].filter(([x, z], i, all) => !taken(x, z) && Math.abs(z + 66) > 9 && Math.abs(z - 60) > 9 && !all.slice(0, i).some(([a, b, w, d]) => Math.abs(a - x) < (w + 13) / 2 && Math.abs(b - z) < (d + 12) / 2)).slice(0, 1650)

/** The street along the ridge, which bends a little to the east as it runs south. */
const main = Array.from({ length: 12 }, (_, i) => -700 + i * 127).flatMap((z) => [30 + z * 0.02 + 6 * Math.sin(z / 420), z])

export const country: Country = {
  height, houses,
  trees: Array.from({ length: 900 }, (_, i) => {
    const [a, far] = [random() * Math.PI * 2, i < 62 ? 56 + random() * 100 : 130 + Math.sqrt(random()) * 1000]
    return [Math.sin(a) * far, -Math.cos(a) * far, 5 + random() * 7, 2.4 + random() * 2.2] as const
  }).filter(([x, z]) => !(x > 10 && x < 40) && !houses.some(([a, b, w, d]) => Math.abs(a - x) < w / 2 + 2 && Math.abs(b - z) < d / 2 + 2)),
  streets: [[9, ...main], [6, 27, -66, -40, -66, -96, -62], [6, 33, 60, -40, 62, -96, 58], ...LANES.map((x, i) => [i % 2 ? 3.4 : 4.4, x, -520, x + 2, 0, x - 2, 520]), [7, 27, -250, 240, -262, 520, -230], [7, 190, -500, 200, 0, 190, 500]],
  areas: { park: [flat(rect(-50, 74, 20, 120))], village: [flat(rect(-640, -560, -64, 560)), flat(rect(-60, -760, 260, -70)), flat(rect(-60, 66, 420, 700))] },
  colour: '#5f7440',
}

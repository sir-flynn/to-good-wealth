import { chance } from '../../kit/random'
import { flat, rect } from '../curves'
import type { Country } from '../kind'

const random = chance(1209)
/** Rows of small brick houses beyond the railway and to the north, as the edge of a town has them. */
const houses = Array.from({ length: 150 }, (_, i) => {
  const [row, place] = [Math.floor(i / 15), i % 15]
  const [x, z] = row < 6 ? [-430 - row * 62 - random() * 6, -420 + place * 46 + row * 9] : [-330 + place * 34, -640 - (row - 6) * 58]
  return [x, z, 9 + random() * 3, 8 + random() * 2, 6.5 + random() * 2] as const
})

/** As flat as land can be, but for the chalk hills in the south-east. */
export const country: Country = {
  height(x, z) {
    const [far, bearing] = [Math.hypot(x, z), Math.atan2(x, -z) * 180 / Math.PI]
    const hill = Math.exp(-(((bearing - 120) / 11) ** 2)) * Math.min(1, Math.max(0, (far - 1100) / 900)) * Math.max(0, 1 - Math.max(0, far - 2600) / 2600)
    return hill * (56 + 8 * Math.sin(far / 190 + bearing / 3)) + Math.sin(x / 210) * 0.35 * Math.min(1, far / 400)
  },
  houses,
  trees: Array.from({ length: 420 }, (_, i) => {
    const [a, r] = [random() * 6.3, 190 + random() ** 1.5 * 800]
    return i % 2 ? [Math.sin(a) * r, Math.cos(a) * r, 7 + random() * 8, 2.5 + random() * 2] as const : [-400 - random() * 420, -450 + random() * 720, 6 + random() * 6, 2.5 + random() * 1.5] as const
  }),
  streets: [[12, -44, 700, -173, -780], [7, -460, -440, -400, 260], [7, -585, -440, -520, 260], [7, -350, -610, 180, -610], [9, 150, 20, 420, -106], [9, 60, -560, 520, -260]],
  areas: { field: [rect(-250, 330, 60, 560), rect(80, 300, 420, 540), rect(330, 60, 720, 280), rect(-240, 580, 120, 900), rect(140, 560, 560, 860)].map(flat), park: [flat(rect(160, -240, 320, -40))] },
  colour: '#6d7842',
}

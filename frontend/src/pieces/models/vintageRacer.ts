import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Section } from '../kit/surfaces'

/** A leather strap hugging the bonnet at z. */
const strap = (z: number, width: number, roof: number): Section[] => [[z - 0.7, width, 3.4, roof, 2.5], [z + 0.7, width, 3.4, roof, 2.5]]

/** A grand prix car of the 1950s: a cigar body, an oval nose, a pointed tail and tall thin wheels out in the air. */
export function vintageRacer(s: Sculpture) {
  s.body('paint', [
    [-31, 0.5, 9.4, 10.4, 2], [-25, 3.6, 6.4, 14, 2.1], [-16, 6.2, 4.4, 16.6, 2.3], [-6, 6.8, 3.8, 15.4, 2.5], [4, 6.6, 3.6, 15, 2.5],
    [14, 5.9, 3.8, 13.8, 2.4], [23, 4.7, 4.6, 12.2, 2.2], [28.6, 3.4, 5.8, 10.8, 2.1],
  ], { rings: 13, around: 12 })
  s.body('metal', [[28.2, 3.5, 5.7, 10.9, 2.1], [29.4, 3.2, 6, 10.6, 2.1]], { rings: 1, around: 12 })
  s.ball('glass', [2.5, 1.7, 0.5], [0, 8.3, 29.3], { around: 8 })
  for (const x of [-1.3, 0, 1.3]) s.face('metal', [[x - 0.2, 6.7], [x + 0.2, 6.7], [x + 0.2, 9.9], [x - 0.2, 9.9]], 0.4, { at: [0, 0, 29.7], bevel: 0 })
  s.body('dusk', strap(18, 5.7, 13.3), { rings: 1, around: 12 })
  s.ball('glass', [4.4, 1.5, 5.4], [0, 15, -5.4], { around: 8 })
  s.ball('dusk', [2.8, 3, 1.4], [0, 16.8, -10.6], { around: 7 })
  s.ball('paint', [2.8, 3.4, 9], [0, 15, -15.4], { around: 8 })
  s.face('glass', [[-4, 0], [4, 0], [3, 3.6], [-3, 3.6]], 0.5, { at: [0, 14.6, 1.4], turn: [-0.6, 0, 0], bevel: 0 })
  for (const z of [4, 6.6, 9.2, 11.8]) s.profile('dusk', [[z, 8.4], [z + 0.9, 8.4], [z + 1.6, 11.6], [z + 0.7, 11.6]], 13.6 - z * 0.1, { bevel: 0 })
  bothSides((side) => {
    s.turned('plaster', [[3.2, -1.4], [3.2, 0.4], [0, 0.5]], { at: [side * 6.5, 10, -6.6], turn: [0, 0, -side * 1.5], around: 14 })
    s.wheel(side * 12, 6.6, -17, 6.6, 3.4)
    s.wheel(side * 12, 6.2, 17.4, 6.2, 2.8)
  })
  s.rod('metal', [-12, 6.6, -17], [12, 6.6, -17], 0.8)
  s.rod('metal', [-12, 6.2, 17.4], [12, 6.2, 17.4], 0.8)
  s.limb('metal', [[5.6, 9, 13, 1], [7.8, 7.4, 9, 1], [8, 7, -8, 1], [7.6, 9, -27, 1.3]], { rings: 5, around: 6 })
}

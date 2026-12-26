import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Point } from '../kit/surfaces'

/** The case from above: a straight bass side at -x and the long S of the treble side at +x. */
const CASE: Point[] = [[-21, 13], [21, 13], [21, -1], [20.2, -6], [17.4, -10.6], [12.6, -14], [8, -17.6], [5.4, -22], [2.6, -28], [-2.4, -31.6], [-9, -33], [-16, -32], [-20, -28.6], [-21, -24]]
const inset = (by: number): Point[] => CASE.map(([x, z]) => [x * (1 - by / 21), z * (1 - by / 30)])
/** Two octaves of black keys, in twos and threes. */
const BLACK_KEYS = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].map((i) => -14.2 + i * 2.37)
/** The lid turns about the bass side, so its outline is measured from there. */
const LID: Point[] = CASE.filter(([, z]) => z < 0).map(([x, z]) => [x + 21, z])

export function piano(s: Sculpture) {
  s.plan('paint', CASE, 7.4, { at: [0, 21.6, 0], bevel: 0.7 })
  s.plan('metal', inset(2), 0.5, { at: [0, 25.2, -1], bevel: 0 })
  s.plan('paint', [[0, 7], ...LID, [0, -24]].filter(([x, z], i, all) => i === all.length - 1 || x !== 0 || z === 7) as Point[], 1.3, { at: [-21, 25.8, 0], turn: [0, 0, 0.66], bevel: 0.4 })
  s.rod('metal', [18, 25, -3], [11, 50, -3], 0.6)
  s.box('paint', [34, 6, 0.9], [0, 28.2, 7], { radius: 0.4, turn: [-0.3, 0, 0] })
  s.box('paint', [42, 2.6, 11], [0, 18.8, 17], { radius: 0.9 })
  s.box('plaster', [36.4, 1.6, 8.4], [0, 20.4, 17], { radius: 0.4 })
  for (const x of BLACK_KEYS) s.profile('dusk', [[13, 20.6], [18, 20.6], [17.6, 22], [13, 22]], 1.3, { at: [x, 0, 0], bevel: 0 })
  bothSides((side) => {
    s.box('paint', [2.9, 5.4, 11], [side * 19.6, 21, 17], { radius: 0.9 })
    s.box('metal', [0.9, 11, 5.4], [side * 7, 5.5, 30.6], { radius: 0.4 })
    s.rod('metal', [side * 2, 3, 6], [side * 2, 18, 5], 0.5)
  })
  s.box('metal', [6.4, 1.4, 4], [0, 2.4, 7], { radius: 0.5 })
  for (const [x, z] of [[-17, 9], [17, 9], [-8, -26]]) {
    s.turned('paint', [[1.2, 1.8], [1.5, 6], [2.5, 14], [2.9, 18.4]], { at: [x, 0, z], around: 8 })
    s.ball('metal', [1.5, 1.5, 1.5], [x, 1.5, z], { around: 7 })
  }
  s.box('dusk', [18, 2.8, 7.4], [0, 11.8, 30.6], { radius: 1.1 })
}

import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Point } from '../kit/surfaces'

const WINDOWS = [-8, -4, 0, 4, 8, 12]
/** Cabin glass runs right through the fuselage, so one slab shows on both sides. */
const window = (z: number): Point[] => [[z - 1.1, 18.5], [z - 0.5, 17.9], [z + 0.5, 17.9], [z + 1.1, 18.5], [z + 1.1, 19.9], [z + 0.5, 20.5], [z - 0.5, 20.5], [z - 1.1, 19.9]]

/** A long-range business jet: slim swept wings with winglets, engines on the tail and a high tailplane. */
export function jet(s: Sculpture) {
  s.stand(15)
  s.body('paint', [
    [-32, 0.6, 20, 21.6, 2], [-25, 2, 17.8, 21.8, 2], [-15, 3.7, 14.8, 22.2, 2], [-5, 4, 14, 22.2, 2], [12, 4, 14, 22.2, 2], [20, 3.8, 14, 21.6, 2], [26, 2.7, 14.4, 19.2, 2], [30, 0.9, 15.6, 17.4, 2],
  ], { rings: 15, around: 14 })
  for (const z of WINDOWS) s.profile('glass', window(z), 8, { bevel: 0 })
  s.body('glass', [[19.4, 2.7, 19.2, 21.9, 2.4], [22, 2.9, 18.4, 21.3, 2.4], [25, 2.5, 17.8, 19.8, 2.4]], { rings: 3, around: 10 })
  s.profile('plaster', [[-17, 21.4], [-21, 23.6], [-28, 35], [-33.4, 35], [-30, 20.6]], 1.4, { bevel: 0.5 })
  s.plan('paint', [[0, -25.6], [11.6, -31.6], [11.6, -34], [0, -32], [-11.6, -34], [-11.6, -31.6]], 1.1, { at: [0, 35, 0], bevel: 0.4 })
  bothSides((side) => {
    s.plan('paint', [[0, 10], [3.6, 7], [10, 1.6], [30, -12.4], [30, -16.6], [11, -8.6], [3.6, -8], [0, -8]].map(([x, z]): Point => [side * x, z]), 1.4, {
      at: [0, 15, 0], turn: [0, 0, side * 0.06], bevel: 0.5,
    })
    s.profile('paint', [[-12.2, 0], [-16, 5.6], [-18.6, 5.6], [-16.8, 0]], 1, { at: [side * 29.6, 16.8, 0], turn: [0, 0, -side * 0.2], bevel: 0.35 })
    s.turned('dusk', [[1.5, -8], [2.6, -4], [3, 2], [2.6, 5]], { at: [side * 6.8, 21, -17.6], turn: [Math.PI / 2, 0, 0], around: 12 })
    s.turned('metal', [[2.7, -0.6], [2.9, 0], [2.3, 0.6], [1.9, -0.8], [0, -1]], { at: [side * 6.8, 21, -12.6], turn: [Math.PI / 2, 0, 0], around: 12 })
    s.box('paint', [5, 1, 7], [side * 3.6, 20.6, -18], { radius: 0.4 })
  })
}

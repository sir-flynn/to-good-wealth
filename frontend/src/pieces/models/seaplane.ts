import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Point } from '../kit/surfaces'

const FLOAT = 10
const wing: Point[] = [[31, 6.4], [34, 4], [34, 0], [31, -2.6], [0, -3.4], [-31, -2.6], [-34, 0], [-34, 4], [-31, 6.4], [0, 6.6]]

/** A bush plane: a blunt round engine, a high straight wing, a tall rounded fin and long floats. */
export function seaplane(s: Sculpture) {
  s.body('paint', [[-27, 0.9, 20.4, 23, 2.4], [-14, 3, 17.4, 24.4, 2.8], [-5, 4.6, 14.6, 26.4, 3.4], [5, 4.8, 14, 26.4, 3.4], [10, 4.8, 14, 23.6, 3], [17, 4.1, 14.4, 22.4, 2.1]], { rings: 11, around: 12 })
  s.turned('metal', [[4.6, 0], [4.7, 1.6], [3.6, 2.6]], { at: [0, 18.4, 16.6], turn: [Math.PI / 2, 0, 0], around: 14 })
  s.turned('glass', [[3.7, 0], [0, 0.6]], { at: [0, 18.4, 18.6], turn: [Math.PI / 2, 0, 0], around: 12 })
  s.turned('metal', [[1.5, 0], [1, 2], [0, 2.8]], { at: [0, 18.4, 19], turn: [Math.PI / 2, 0, 0], around: 8 })
  s.box('dusk', [1.8, 17, 0.6], [0, 18.4, 20.4], { radius: 0.25, turn: [0, 0, 0.7] })
  s.profile('glass', [[0.4, 20.6], [6, 20.6], [6, 24.8], [0.4, 24.8]], 9.9, { bevel: 0 })
  s.profile('glass', [[-6, 20.8], [-1, 20.6], [-1, 24.6], [-6, 24.2]], 9.6, { bevel: 0 })
  s.box('glass', [7.8, 4.4, 0.8], [0, 24.4, 8.4], { radius: 0.3, turn: [-0.85, 0, 0] })
  s.plan('paint', wing, 1.8, { at: [0, 27, 0], bevel: 0.6 })
  s.plan('paint', [[11, -21], [12, -23], [11, -26], [2, -27], [-2, -27], [-11, -26], [-12, -23], [-11, -21]], 1.1, { at: [0, 22, 0], bevel: 0.4 })
  s.profile('plaster', [[-16, 23.4], [-21, 27], [-23.6, 33], [-26, 34.6], [-28.4, 33.4], [-29, 28], [-27.8, 20.6]], 1.4, { bevel: 0.5 })
  bothSides((side) => {
    s.hull('plaster', [[-20, 0.8, 3.6, 5], [-8, 2.6, 0.6, 5], [6, 3, 0, 5.4], [16, 2, 1.4, 6.2], [22, 0.3, 5, 6.8]], { rings: 9, around: 7, at: [side * FLOAT, 0, 0] })
    s.rod('metal', [side * FLOAT, 5, 9], [side * 3.8, 15, 7], 0.55)
    s.rod('metal', [side * FLOAT, 5, -5], [side * 3.8, 16, -3], 0.55)
    s.rod('metal', [side * 4.4, 16, 2.4], [side * 19, 26.6, 2.4], 0.55)
    s.plan('plaster', [[27, 5.9], [30, 5.8], [30, -2], [27, -2.1]].map(([x, z]): Point => [side * x, z]), 2, { at: [0, 27, 0], bevel: 0 })
  })
  s.rod('metal', [-FLOAT, 5.4, 9], [FLOAT, 5.4, 9], 0.45)
  s.rod('metal', [-FLOAT, 4.8, -5], [FLOAT, 4.8, -5], 0.45)
}

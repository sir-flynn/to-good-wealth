import { bothSides, type Sculpture } from '../kit/Sculpture'

const FRONT_AXLE = 17
const REAR_AXLE = -16

/** A 1960s sports car: a long bonnet, the seats well back, and wings swelling over each wheel. */
export function roadster(s: Sculpture) {
  s.body('paint', [
    [-30, 5, 6.4, 9, 2.4], [-26, 8.8, 4, 11.2, 2.6], [-19, 10, 2.6, 12.8, 2.8], [-9, 10, 2.4, 12.2, 3], [1, 10, 2.4, 12.2, 3],
    [11, 9.6, 2.4, 11.6, 2.8], [20, 9, 2.8, 10.2, 2.6], [27, 6.6, 3.8, 8.4, 2.4], [30.4, 3, 5, 7, 2.2],
  ], { rings: 14, around: 12 })
  s.ball('glass', [7.6, 1.4, 8], [0, 12, -7.6], { around: 8 })
  s.box('dusk', [14, 2, 4], [0, 12.9, -15.6], { radius: 0.9 })
  s.ball('glass', [3.6, 1.2, 1.4], [0, 6, 29.6], { around: 8 })
  s.box('metal', [11, 0.8, 0.9], [0, 5.8, 30.2], { radius: 0.3 })
  bothSides((side) => {
    s.ball('paint', [3.5, 3.9, 12.6], [side * 7.6, 8.4, FRONT_AXLE - 0.4], { around: 8 })
    s.ball('paint', [3.6, 4.6, 12.4], [side * 7.6, 9, REAR_AXLE], { around: 8 })
    s.turned('plaster', [[1.8, -1.6], [1.6, 0.2], [0, 0.8]], { around: 9, at: [side * 7.7, 9.2, 27.7], turn: [1.05, 0, 0] })
    s.box('plaster', [5.4, 5.4, 2.2], [side * 3.6, 13.4, -11.6], { radius: 1, turn: [-0.25, 0, 0] })
    s.wheel(side * 9.9, 4.9, REAR_AXLE, 4.9, 3.4)
    s.wheel(side * 9.9, 4.9, FRONT_AXLE, 4.9, 3.4)
  })
  s.face('glass', [[-8, 0], [8, 0], [6.8, 4.8], [-6.8, 4.8]], 0.5, { at: [0, 11.4, 1.6], turn: [-0.75, 0, 0], bevel: 0 })
  s.rod('metal', [-6.8, 15, -1.7], [6.8, 15, -1.7], 0.45)
}

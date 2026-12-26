import { bothSides, type Sculpture } from '../kit/Sculpture'

const FRONT_AXLE = 17.6
const REAR_AXLE = -15.6

/** A 1960s British grand tourer: a long bonnet, a closed fastback cabin and the wide stepped grille. */
export function austereMerton(s: Sculpture) {
  s.body('paint', [
    [-30.5, 7, 6.6, 9.4, 2.8], [-26, 9.4, 4, 11.4, 2.8], [-16, 10.2, 2.8, 12.2, 3], [-4, 10.2, 2.4, 11.8, 3.2],
    [8, 10, 2.4, 11.8, 3], [18, 9.7, 2.6, 11.2, 2.8], [26, 8.9, 3.2, 10, 2.8], [30, 7.2, 4, 8.8, 2.8],
  ], { rings: 12, around: 10 })
  s.body('glass', [
    [-25, 6, 9, 11, 2.6], [-17, 7.6, 9, 14.8, 2.8], [-8, 8, 9, 17, 3], [0, 7.8, 9, 16.4, 3], [7.5, 7, 9, 11.4, 2.8],
  ], { rings: 6, around: 8 })
  s.body('paint', [
    [-13.5, 6.4, 14.6, 16.2, 2.6], [-8, 6.9, 15.2, 17.7, 2.6], [-2, 6.7, 15.2, 17.1, 2.6], [1.4, 6.4, 14.6, 16.6, 2.6],
  ], { rings: 4, around: 8 })
  s.face('metal', [[-6.2, 4.5], [6.2, 4.5], [6.2, 6.8], [3.9, 7.3], [2.9, 8.7], [-2.9, 8.7], [-3.9, 7.3], [-6.2, 6.8]], 1.2, { at: [0, 0, 30], bevel: 0.2 })
  s.face('glass', [[-5.5, 5.1], [5.5, 5.1], [5.5, 6.4], [3.4, 6.8], [2.4, 8.1], [-2.4, 8.1], [-3.4, 6.8], [-5.5, 6.4]], 0.4, { at: [0, 0, 30.7], bevel: 0 })
  s.box('metal', [16, 1, 1], [0, 3.8, 30.2], { radius: 0.3 })
  s.box('metal', [15, 1, 1], [0, 5.8, -30.2], { radius: 0.3 })
  bothSides((side) => {
    s.ball('paint', [3.3, 3.8, 12.4], [side * 7.7, 8.6, FRONT_AXLE - 0.6], { around: 8 })
    s.ball('paint', [3.4, 4.2, 12], [side * 7.7, 9, REAR_AXLE], { around: 8 })
    s.turned('plaster', [[1.8, -1.6], [1.6, 0.2], [0, 0.8]], { around: 9, at: [side * 7.7, 9.2, 28], turn: [1.25, 0, 0] })
    s.box('metal', [0.6, 0.7, 6], [side * 10.1, 8.4, 6.4], { radius: 0.2 })
    s.wheel(side * 9.7, 4.9, REAR_AXLE, 4.9, 3.2)
    s.wheel(side * 9.7, 4.9, FRONT_AXLE, 4.9, 3.2)
  })
}

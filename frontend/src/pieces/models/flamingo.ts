import { bothSides, type Sculpture } from '../kit/Sculpture'

/** Resting on one leg: the ankle of the other folds backwards, as a flamingo's does. */
export function flamingo(s: Sculpture) {
  s.turned('dusk', [[10, 0], [10, 0.9], [9, 1.7], [0, 1.9]], { around: 20 })
  s.body('paint', [[-19, 0.7, 28, 30, 2], [-14, 3.4, 27.4, 34.6, 2.1], [-6, 5.4, 27.8, 38.8, 2.2], [2, 5.4, 29, 39.8, 2.2], [7, 3.6, 31.4, 39.4, 2.1], [10, 1.2, 34, 38, 2]], { rings: 9, around: 12 })
  s.limb('paint', [
    [0, 35.6, 4, 3.4], [0, 36.6, 9.6, 2.7], [0, 40.6, 13.4, 1.9], [0, 46.4, 12, 1.7], [0, 52, 8.4, 1.6], [0, 57.6, 7.4, 1.6], [0, 61.6, 10, 1.8], [0, 61.6, 13.8, 2.4], [0, 59.4, 16.6, 1.8],
  ], { rings: 20, around: 8 })
  s.limb('plaster', [[0, 59.8, 16, 1.8], [0, 57.6, 18.8, 1.45]], { rings: 1, around: 8 })
  s.limb('dusk', [[0, 57.8, 18.6, 1.5], [0, 55, 20, 1.3], [0, 52.6, 19.2, 0.5]], { rings: 3, around: 8 })
  s.limb('metal', [[0.8, 30, -1, 1.4], [0.8, 16.6, 0, 0.85], [0.8, 15.4, 0, 1.25], [0.8, 14, 0, 0.8], [0.8, 1.6, 0.6, 0.8]], { rings: 8, around: 6 })
  s.limb('metal', [[-1.8, 30, -1, 1.4], [-1.8, 20.4, -9.6, 0.85]], { rings: 2, around: 6 })
  s.limb('metal', [[-1.8, 20.4, -9.6, 1.2], [-1.4, 20, 2, 0.75], [-1, 17, 5, 0.6]], { rings: 4, around: 6 })
  bothSides((side) => {
    s.ball('paint', [1.9, 4.6, 10], [side * 4.5, 34, -5.4], { around: 10, turn: [-0.2, side * 0.14, 0] })
    s.ball('dusk', [0.9, 1.6, 4.6], [side * 2.8, 30.6, -15], { around: 7, turn: [-0.3, side * 0.3, 0] })
    s.ball('glass', [0.5, 0.8, 0.8], [side * 2, 62.2, 13.8], { around: 7 })
  })
}

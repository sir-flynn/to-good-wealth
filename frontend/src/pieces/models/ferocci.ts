import { bothSides, type Sculpture } from '../kit/Sculpture'

const FRONT_AXLE = 17
const REAR_AXLE = -16.6

/** A 1980s Italian supercar: a low wedge nose, the cabin well forward, slats over the engine and a wing across the whole tail. */
export function ferocci(s: Sculpture) {
  s.body('paint', [
    [-29.5, 11.2, 4.6, 11.6, 5], [-22, 12, 3, 12.2, 5], [-10, 11.6, 2.2, 11.8, 5], [2, 11.2, 2.2, 10.8, 5],
    [12, 11.2, 2.2, 9.8, 4.6], [22, 10.8, 2.6, 7.8, 4.2], [30, 8.8, 3.4, 5.4, 3.4],
  ], { rings: 9, around: 12 })
  s.body('glass', [
    [-21, 7, 9, 12.2, 3.4], [-12, 7.9, 9, 14.8, 3.4], [-4, 8.3, 9, 15.6, 3.4], [4, 8.2, 8, 14, 3.4], [13, 7.6, 7, 9.8, 3.2],
  ], { rings: 6, around: 8 })
  s.body('paint', [
    [-11, 7, 13.4, 15.4, 3], [-5, 7.2, 14, 16.2, 3], [0, 7, 13.6, 15.7, 3], [2.8, 6.7, 13, 14.8, 3],
  ], { rings: 4, around: 8 })
  for (const [z, y] of [[-13.6, 14.6], [-16.2, 13.9], [-18.8, 13.2]]) s.box('paint', [13, 0.5, 1.3], [0, y, z], { radius: 0.2 })
  s.box('paint', [23.6, 1, 5], [0, 17.2, -27.4], { radius: 0.4, turn: [0.08, 0, 0] })
  s.box('dusk', [19, 3.4, 0.8], [0, 8.6, -29.4], { radius: 0.3 })
  bothSides((side) => {
    s.profile('paint', [[-29.8, 10.6], [-20.5, 11.4], [-25, 17.2], [-29.8, 17.2]], 1.1, { at: [side * 11.2, 0, 0], bevel: 0.2 })
    s.ball('paint', [2.6, 4.2, 9], [side * 9.6, 7.2, FRONT_AXLE - 0.6], { around: 8 })
    s.box('plaster', [4, 0.9, 1.6], [side * 6.8, 6.4, 27.2], { radius: 0.3, turn: [0.3, 0, 0] })
    s.profile('glass', [[-8.6, 6.4], [-3.4, 7.6], [-8.6, 9.6]], 0.6, { at: [side * 11.6, 0, 0], bevel: 0 })
    for (const x of [5, 8]) s.turned('metal', [[1.2, 0], [1, 0.5], [0, 0.6]], { around: 6, at: [side * x, 8.6, -29.7], turn: [-Math.PI / 2, 0, 0] })
    s.wheel(side * 11, 4.9, REAR_AXLE, 4.9, 4.2)
    s.wheel(side * 10.8, 4.7, FRONT_AXLE, 4.7, 3.6)
  })
}

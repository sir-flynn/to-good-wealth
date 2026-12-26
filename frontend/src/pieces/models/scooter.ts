import { bothSides, type Sculpture } from '../kit/Sculpture'

/** The classic Italian scooter: small wheels, swelling side cowls and a wide curved leg shield. */
export function scooter(s: Sculpture) {
  s.body('paint', [[-25, 1.4, 12, 15, 2.4], [-19, 4, 8, 18, 2.4], [-10, 4.4, 6.4, 19, 2.6], [-3, 4, 6, 18, 2.6], [0, 3, 6, 14, 3]], { rings: 6, around: 10 })
  s.box('paint', [10, 2, 19], [0, 6, 5.4], { radius: 0.9 })
  s.box('dusk', [6.6, 0.8, 11], [0, 7.2, 5], { radius: 0.3 })
  s.limb('paint', [[0, 7, 14.4, 2], [0, 15, 13.6, 2.2], [0, 24, 11.6, 2], [0, 30.4, 10, 2.4]], { rings: 4, around: 8 })
  s.body('dusk', [[-22, 2.6, 18.6, 20.4, 3], [-17, 4.6, 18.4, 22, 3], [-10, 4.8, 18.2, 21, 3], [-6, 4.4, 18.2, 21.8, 3], [-1, 2.2, 18, 20, 3]], { rings: 5, around: 8 })
  s.limb('paint', [[-7, 31, 8.6, 1], [0, 31.4, 10.6, 1.8], [7, 31, 8.6, 1]], { rings: 4, around: 6 })
  s.ball('paint', [3, 3, 3], [0, 31.8, 12], { around: 8 })
  s.turned('plaster', [[2.4, 0], [2, 0.8], [0, 1.2]], { around: 7, at: [0, 31.9, 14.2], turn: [Math.PI / 2, 0, 0] })
  bothSides((side) => {
    s.ball('paint', [3.2, 5.4, 9.4], [side * 4.4, 12.4, -14.6], { around: 9, turn: [-0.12, side * 0.1, 0] })
    s.face('paint', [[-0.6, 0], [4.6, 0.4], [7, 4], [7, 14], [5.4, 19.6], [-0.6, 21]], 1.2, {
      at: [0, 6, 14.6], turn: [-0.14, side > 0 ? 0.32 : Math.PI - 0.32, 0], bevel: 0.4, smooth: 10,
    })
    s.rod('dusk', [side * 11.4, 30.6, 7], [side * 6.8, 31, 8.8], 1.3)
    s.rod('metal', [side * 6, 31.4, 9.4], [side * 8, 36.4, 9], 0.4)
    s.ball('metal', [2, 1.7, 0.6], [side * 8.2, 37.4, 9], { around: 6 })
  })
  s.limb('paint', [[0, 7, 12.4, 1.4], [0, 11, 15.6, 3], [0, 12.2, 20, 3.3], [0, 10, 24.6, 2.9], [0, 6.6, 26.8, 1.2]], { rings: 6, around: 8 })
  s.wheel(0, 5.6, 19.4, 5.6, 3.4)
  s.wheel(0, 5.6, -15.2, 5.6, 3.4)
}

import { bothSides, type Sculpture } from '../kit/Sculpture'

/** The lake swan: a broad hull, half-raised feathered wings and two seats behind a curving neck. */
export function swanPedalo(s: Sculpture) {
  s.hull('paint', [[-28, 1, 11, 16], [-21, 7.4, 3, 13.4], [-8, 11.4, 0, 12], [8, 11, 0, 12], [17, 7.8, 1.4, 11.6], [22, 4, 4.4, 10.8], [24.6, 1, 7.6, 10]], { rings: 13, around: 10 })
  s.limb('paint', [[0, 5.6, 13, 6.4], [0, 13, 17.8, 6.8], [0, 23, 18.6, 4.2], [0, 31, 14.4, 3.1], [0, 38.6, 12.4, 2.7], [0, 44, 15.6, 2.8], [0, 44.6, 19.6, 3.4], [0, 42.4, 23.4, 2.4]], { rings: 15, around: 10 })
  s.limb('dusk', [[0, 43, 22.4, 2.5], [0, 41.4, 24.8, 2.1]], { rings: 1, around: 8 })
  s.limb('metal', [[0, 41.8, 24.2, 1.9], [0, 39.8, 27.4, 1.4], [0, 38, 29.8, 0.6]], { rings: 3, around: 8 })
  s.ball('dusk', [1.2, 1.2, 1.4], [0, 43.9, 24], { around: 7 })
  s.limb('paint', [[0, 11, -19, 5], [0, 17, -25, 3.6], [0, 23, -30, 0.6]], { rings: 5, around: 8 })
  s.box('dusk', [15, 1, 22], [0, 12.2, -3], { radius: 0.4 })
  bothSides((side) => {
    s.profile('paint', [
      [13, 9], [13.6, 14.6], [9, 19.4], [0, 22.4], [-12, 25.4], [-25, 28.6], [-21, 24.4], [-24.6, 23.6], [-19.4, 20], [-22.4, 18.4], [-17, 15.4], [-14, 11], [0, 7.4],
    ], 2.6, { at: [side * 10.8, 0, 0], turn: [0, 0, -side * 0.2], bevel: 0.9 })
    s.box('plaster', [6.4, 2.6, 6], [side * 3.6, 13.8, -4], { radius: 1.1 })
    s.box('plaster', [6.4, 9, 2.4], [side * 3.6, 17, -8.4], { radius: 1.1, turn: [-0.2, 0, 0] })
    s.ball('glass', [0.7, 0.9, 0.9], [side * 2.9, 45.2, 20.8], { around: 7 })
  })
}

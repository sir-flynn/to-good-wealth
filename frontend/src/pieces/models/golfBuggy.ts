import { bothSides, type Sculpture } from '../kit/Sculpture'

/** Two seats, a flat step-in floor, a sloping cowl and the clubs strapped on behind. */
export function golfBuggy(s: Sculpture) {
  s.profile('paint', [[-21.6, 5], [-22.6, 7], [-22, 13], [-20, 14.8], [-6.6, 14.8], [-5, 13.4], [-4.4, 6], [-3, 5]], 20.4, { bevel: 1.4 })
  s.profile('paint', [[-6, 3.6], [8, 3.6], [10, 5], [22.4, 5], [23.6, 6.4], [22.8, 9], [18, 12.6], [12.4, 15], [10, 15], [7, 6.4], [-6, 6.4]], 20, { bevel: 1.2 })
  s.box('dusk', [16, 0.6, 11], [0, 6.5, 1.4], { radius: 0.2 })
  s.box('dusk', [18, 2, 1.8], [0, 5, 24], { radius: 0.7 })
  s.box('plaster', [18.4, 3, 9], [0, 16.2, -11], { radius: 1.3 })
  s.box('plaster', [18.4, 7.4, 2.6], [0, 21.4, -16], { radius: 1.2, turn: [-0.16, 0, 0] })
  s.body('paint', [[-20.6, 9.6, 35.2, 36.4, 4], [-18, 11.4, 34.8, 37.2, 4], [0, 11.8, 34.8, 38, 4], [11, 11.4, 34.8, 37.4, 4], [14, 9.6, 35, 36.2, 4]], { rings: 5, around: 12 })
  bothSides((side) => {
    s.rod('metal', [side * 9, 13, -19.4], [side * 9.6, 36, -17.4], 0.7)
    s.rod('metal', [side * 9, 13.4, 13.4], [side * 9.6, 36, 8.6], 0.7)
    s.turned('plaster', [[1.7, 0], [1.5, 0.7], [0, 1]], { around: 8, at: [side * 6.6, 9.6, 22.2], turn: [Math.PI / 2 - 0.4, 0, 0] })
    s.wheel(side * 9.4, 4.7, -15, 4.7, 4)
    s.wheel(side * 9.4, 4.7, 15.4, 4.7, 4)
    s.turned('dusk', [[2.3, 0], [2.7, 11], [1.9, 11.2], [0, 9]], { at: [side * 4.2, 10, -23.6], turn: [-0.14, 0, 0], around: 9 })
    for (const lean of [-1.1, 1.1]) {
      s.rod('metal', [side * 4.2, 19, -25], [side * 4.2 + lean, 28, -26.4], 0.4)
      s.ball('metal', [1.6, 1.1, 1], [side * 4.2 + lean * 1.5, 28.6, -26.4], { around: 6 })
    }
  })
  s.limb('dusk', [[-7.4, 18.6, 6, 0.6], [-4.6, 21, 4.6, 0.6], [-1.8, 18.6, 6, 0.6], [-4.6, 16.2, 7.4, 0.6], [-7.4, 18.6, 6, 0.6]], { rings: 8, around: 4 })
  s.rod('dusk', [-4.6, 14, 11], [-4.6, 18.6, 6], 0.6)
}

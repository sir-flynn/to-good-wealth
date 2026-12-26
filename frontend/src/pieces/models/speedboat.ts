import { bothSides, type Sculpture } from '../kit/Sculpture'

const TRIM = [-0.07, 0, 0] as const

/** A runabout with its bow lifted, a raked screen and two outboard engines. */
export function speedboat(s: Sculpture) {
  s.hull('paint', [[-27, 9, 1, 9.4], [-14, 9.8, 0, 10], [2, 9.6, 0, 10.6], [15, 7.4, 1.2, 11], [25, 3.6, 4.6, 11], [32, 0.15, 10, 10.8]], { rings: 14, around: 12, turn: TRIM, at: [0, 0.9, 0] })
  s.plan('plaster', [[0, 30], [3, 24], [6.4, 15], [8.4, 5], [-8.4, 5], [-6.4, 15], [-3, 24]], 1, { at: [0, 12, 0], turn: TRIM, bevel: 0.3 })
  s.plan('dusk', [[0, 28], [1.3, 20], [1.3, 5.4], [-1.3, 5.4], [-1.3, 20]], 1, { at: [0, 12.4, 0], turn: TRIM, bevel: 0.2 })
  s.box('glass', [15.4, 1.6, 21], [0, 10.4, -6.4], { radius: 0.4, turn: TRIM })
  s.box('plaster', [15, 2.6, 4.6], [0, 10.6, -14.4], { radius: 1 })
  s.box('plaster', [15, 5, 1.8], [0, 12.2, -17.4], { radius: 0.8, turn: [-0.2, 0, 0] })
  s.face('glass', [[-6.4, 0], [6.4, 0], [5.8, 5.4], [-5.8, 5.4]], 0.6, { at: [0, 11.8, 6.2], turn: [-0.8, 0, 0], bevel: 0 })
  s.rod('metal', [-5.8, 15.6, 2.3], [5.8, 15.6, 2.3], 0.5)
  s.rod('dusk', [3.6, 11.6, 3], [3.6, 13.6, 0.4], 0.5)
  s.turned('dusk', [[2.2, 0], [2.2, 0.7], [0, 0.7]], { at: [3.6, 13.4, 0.8], turn: [-0.9, 0, 0], around: 10 })
  bothSides((side) => {
    s.rod('metal', [side * 5.8, 15.6, 2.3], [side * 8.6, 11.8, -1.8], 0.45)
    s.box('plaster', [5.4, 2.4, 4.4], [side * 3.8, 11, -4.4], { radius: 0.9 })
    s.box('plaster', [5.4, 5, 1.8], [side * 3.8, 13, -7.2], { radius: 0.8, turn: [-0.2, 0, 0] })
    s.limb('metal', [[side * 8.6, 9, -26, 0.5], [side * 9.7, 9.8, -13, 0.5], [side * 9.5, 11, 2, 0.5], [side * 7.3, 12.4, 15, 0.5], [side * 3.4, 13, 25, 0.4]], { rings: 7, around: 4 })
    s.box('dusk', [4.4, 6.4, 6], [side * 4.2, 12, -30], { radius: 1.6, turn: [-0.08, 0, 0] })
    s.box('metal', [1.6, 9, 2.4], [side * 4.2, 5.4, -29.6], { radius: 0.6 })
  })
}

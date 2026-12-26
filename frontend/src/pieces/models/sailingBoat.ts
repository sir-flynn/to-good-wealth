import { bothSides, type Sculpture } from '../kit/Sculpture'

const MAST = 3

/** A sloop close-hauled: a slim hull with long ends, a full mainsail and a jib set to the bow. */
export function sailingBoat(s: Sculpture) {
  s.hull('paint', [[-26, 4, 5.6, 9], [-19, 6.2, 1.8, 8.2], [-6, 8, 0, 7.8], [6, 7.4, 0, 8.4], [17, 3.8, 1.8, 9.8], [24, 1, 6, 11], [27, 0.12, 9.8, 11.6]], { rings: 14, around: 10 })
  s.plan('plaster', [[0, 23], [3.4, 15], [6.4, 5], [7, -6], [5.4, -18], [3.6, -25], [-3.6, -25], [-5.4, -18], [-7, -6], [-6.4, 5], [-3.4, 15]], 1, { at: [0, 8.7, 0], turn: [-0.05, 0, 0], bevel: 0.3 })
  s.body('plaster', [[-7, 3.8, 8, 12.4, 4], [2, 3.8, 8, 12.4, 4], [8, 2.8, 8, 11.6, 4], [11, 1.4, 8, 10, 4]], { rings: 5, around: 10 })
  s.profile('glass', [[-5, 10.4], [5, 10.4], [4.4, 11.6], [-5, 11.6]], 7.8, { bevel: 0 })
  s.box('dusk', [6.6, 1, 11], [0, 8.8, -14], { radius: 0.3 })
  s.rod('metal', [0, 9.4, -20], [0, 11.6, -15], 0.5)
  s.rod('metal', [0, 8, MAST], [0, 63, MAST], 0.8)
  s.rod('metal', [0, 15.4, MAST], [2.6, 15.4, -21.4], 0.8)
  s.rod('metal', [0, 58, MAST], [0, 11, 26.4], 0.25)
  s.sail('paint', [[0, 16.4, MAST - 0.9], [0, 61.4, MAST - 0.9], [2.6, 16.4, -20.8]], 3, 2.6)
  s.sail('plaster', [[0, 12.6, 25], [0, 55.4, MAST + 1.6], [3.4, 14.4, MAST - 1]], 3)
  bothSides((side) => s.rod('metal', [side * 6.8, 8.6, 1], [0, 50, MAST], 0.25))
}

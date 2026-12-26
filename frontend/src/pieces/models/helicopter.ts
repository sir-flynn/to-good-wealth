import { bothSides, type Sculpture } from '../kit/Sculpture'

/** A light helicopter: a glazed nose, an engine housing under the rotor, a slim boom and skids. */
export function helicopter(s: Sculpture) {
  s.body('paint', [[-14, 1.6, 16, 20.6, 2.2], [-9, 5.6, 10, 23, 2.4], [0, 7.8, 6.6, 24, 2.6], [8, 7.6, 6.2, 22.6, 2.6], [15, 6.4, 6, 17, 2.4], [20.4, 4, 7, 13.4, 2.2], [23, 1, 8.8, 11, 2]], { rings: 12, around: 14 })
  s.body('glass', [[5.6, 6.2, 13.6, 23.6, 2.6], [10, 6.8, 12.4, 22.2, 2.5], [15.6, 6, 10, 18, 2.3], [21.2, 3.2, 9.4, 13.8, 2.1]], { rings: 6, around: 12 })
  s.body('paint', [[-13, 1.6, 19.6, 22, 2.4], [-8, 3.6, 20, 26.4, 3], [-1, 4, 21, 27.4, 3], [4, 2.8, 21, 25, 2.6]], { rings: 5, around: 10 })
  s.limb('paint', [[0, 18.4, -9, 3.4], [0, 19.4, -20, 2], [0, 21, -35, 1.1]], { rings: 4, around: 8 })
  s.profile('plaster', [[-30, 20.6], [-34.6, 30.4], [-38, 30.4], [-35.6, 20], [-37, 14], [-34.4, 14]], 1.2, { bevel: 0.4 })
  s.plan('plaster', [[8, -24.4], [8, -27.4], [-8, -27.4], [-8, -24.4]], 0.9, { at: [0, 20.4, 0], bevel: 0.3 })
  s.box('dusk', [0.6, 12, 1.4], [1.7, 21.6, -35], { radius: 0.2, turn: [0.6, 0, 0] })
  s.rod('metal', [0, 26, -1], [0, 31.4, -1], 1)
  s.turned('metal', [[2.6, 0], [2, 1.6], [0, 2]], { at: [0, 30.4, -1], around: 10 })
  for (const turn of [0.45, 0.45 + Math.PI / 2]) {
    s.plan('dusk', [[31, 0.4], [31, -1.6], [3, -1.8], [-3, -1.2], [-31, -0.4], [-31, 1.6], [-3, 1.8], [3, 1.2]], 0.7, { at: [0, 31.2, -1], turn: [0, turn, 0], bevel: 0 })
  }
  s.profile('glass', [[-4.6, 14], [2.6, 13.4], [2.6, 20.6], [-3.6, 20.6]], 15.8, { bevel: 0 })
  bothSides((side) => {
    s.limb('metal', [[side * 9, 0.9, -14, 0.8], [side * 9, 0.9, 12, 0.8], [side * 9, 1.8, 16, 0.8], [side * 9, 4.4, 18, 0.7]], { rings: 6, around: 6 })
    for (const z of [-7, 8]) s.limb('metal', [[side * 9, 0.9, z, 0.7], [side * 7.6, 5, z, 0.7], [side * 3, 8.4, z, 0.7]], { rings: 3, around: 5 })
  })
}

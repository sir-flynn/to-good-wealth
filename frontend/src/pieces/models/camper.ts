import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Point } from '../kit/surfaces'

const SIDE_WINDOWS = [[-23.4, -13.6], [-12, -3], [-1.4, 7.6], [9.2, 17.4]] as const

/** Window glass runs right through the van, so one slab shows on both sides. */
const pane = (from: number, to: number): Point[] => [[from, 16], [from + 0.8, 15.2], [to - 0.8, 15.2], [to, 16], [to, 20.2], [to - 0.8, 21], [from + 0.8, 21], [from, 20.2]]

/** The split-screen van: two colours meeting in a V on the nose, a rounded roof and a surfboard. */
export function camper(s: Sculpture) {
  s.body('paint', [[-27.4, 9.6, 4.4, 14.4, 5], [-26, 11, 3, 14.6, 5], [0, 11.4, 2.6, 14.6, 7], [24.6, 11, 3, 14.6, 5], [27.4, 9.4, 4.2, 14.4, 4]], { rings: 6, around: 14 })
  s.profile('plaster', [[-26.8, 13.6], [26.4, 13.6], [26, 15.4], [22, 23], [-25.4, 23]], 21.8, { bevel: 1.2 })
  s.body('plaster', [[-26, 8.4, 21, 23.4, 3], [-23.4, 10.6, 20.6, 25, 3], [0, 11.2, 20.6, 26.2, 3], [18, 10.6, 20.6, 25.4, 3], [23, 8.6, 21, 23.2, 3]], { rings: 6, around: 12 })
  for (const [from, to] of SIDE_WINDOWS) s.profile('glass', pane(from, to), 22.2, { bevel: 0 })
  s.face('plaster', [[-9.4, 14.6], [9.4, 14.6], [6.6, 12], [3.4, 8.4], [0, 4.4], [-3.4, 8.4], [-6.6, 12]], 1.6, { at: [0, 0, 27], bevel: 0.4 })
  s.face('glass', [[-8.4, 0], [8.4, 0], [7.6, 5], [-7.6, 5]], 0.5, { at: [0, 15.6, -26.8], turn: [0.1, 0, 0], bevel: 0 })
  bothSides((side) => {
    s.box('glass', [8.4, 5.6, 0.8], [side * 4.7, 18.8, 24.5], { radius: 0.3, turn: [-0.485, 0, 0] })
    s.turned('plaster', [[2, 0], [1.8, 0.8], [0, 1.2]], { around: 10, at: [side * 6.8, 8.4, 27], turn: [Math.PI / 2, 0, 0] })
    s.box('plaster', [21, 1.8, 1.4], [0, 4.4, side * 28], { radius: 0.6 })
    s.wheel(side * 10, 4.6, -15.6, 4.6, 3.6)
    s.wheel(side * 10, 4.6, 15.6, 4.6, 3.6)
  })
  for (const z of [-14, 8]) s.rod('metal', [-9.6, 26.6, z], [9.6, 26.6, z], 0.6)
  s.plan('paint', [[0, 22], [3.6, 14], [4.6, 0], [3.4, -17], [0, -22], [-3.4, -17], [-4.6, 0], [-3.6, 14]], 1.4, { at: [2.6, 28, -3], smooth: 14, bevel: 0.5 })
  s.plan('dusk', [[0.35, 21], [0.35, -21], [-0.35, -21], [-0.35, 21]], 1.5, { at: [2.6, 28, -3], bevel: 0 })
}

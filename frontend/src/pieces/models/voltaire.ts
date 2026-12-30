import { bothSides, type Sculpture } from '../kit/Sculpture'

const FRONT_AXLE = 18
const REAR_AXLE = -16.6

/** A low electric sports car that has learnt to fly: a single glass canopy, flanks that sweep back to the tail, a line of light at each end and a pair of fins spread like a swallow's. */
export function voltaire(s: Sculpture) {
  s.body('paint', [
    [-30.4, 9.8, 5.4, 11, 4], [-25, 11.4, 3.2, 11.8, 4], [-16, 11.8, 2.2, 11.6, 4], [-6, 11, 2, 10, 3.8], [6, 10.6, 2, 9, 3.6],
    [17, 11, 2.2, 8.4, 3.4], [26, 9.8, 2.4, 6.4, 3], [31.4, 6.4, 2.8, 4.6, 2.6],
  ], { rings: 12, around: 12 })
  s.body('glass', [[-26, 3.4, 8, 12.6, 2.6], [-15, 6, 8, 14.4, 2.6], [-5, 7.6, 7.6, 15.6, 2.6], [5, 7.6, 6.6, 13.6, 2.6], [17, 6, 5.6, 8.8, 2.6]], { rings: 7, around: 10 })
  s.box('plaster', [18.6, 0.9, 0.9], [0, 8.8, -30.4], { radius: 0.3 })
  s.box('dusk', [14, 2, 1.4], [0, 5.6, -30], { radius: 0.3 })
  bothSides((side) => {
    s.ball('paint', [2.6, 4.2, 9.4], [side * 9.6, 6.4, FRONT_AXLE - 0.8], { around: 8 })
    s.profile('paint', [[-29, 9], [-3, 8], [2, 10.4], [-5, 14.2], [-14, 13.8], [-29, 12.2]], 2, { at: [side * 7.2, 0, 0], bevel: 0.6 })
    s.box('plaster', [7.4, 0.7, 1], [side * 3.9, 4.9, 29.6], { radius: 0.25, turn: [0, side * 0.32, 0] })
    s.box('dusk', [1.6, 1.4, 20], [side * 10.4, 3, 0.6], { radius: 0.4 })
    s.plan('paint', [[0, 4], [side * 9, -2.8], [side * 9, -5.4], [0, -4]], 0.9, { at: [side * 7.6, 11, -25], turn: [0, 0, side * 0.7], bevel: 0.3 })
    s.wheel(side * 10.9, 5, REAR_AXLE, 5, 4.2)
    s.wheel(side * 10.6, 4.8, FRONT_AXLE, 4.8, 3.6)
  })
}

import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Knot } from '../kit/surfaces'

function hoof(s: Sculpture, at: readonly [number, number, number], turn = 0) {
  s.turned('dusk', [[2.3, 0], [1.5, 3], [0, 3.2]], { at, turn: [turn, 0, 0], around: 8 })
}

/** A riding horse stepping out: as long as it is tall, with an arched neck and one foreleg raised. */
export function horse(s: Sculpture) {
  s.body('paint', [
    [-20.4, 1.6, 26, 32, 2.2], [-18, 5, 22, 35.6, 2.3], [-12, 6.2, 19.8, 36.6, 2.3], [-3, 6, 18.8, 34.4, 2.2], [6, 6, 17.6, 35.6, 2.2], [12, 5.4, 18.2, 36, 2.2], [16.6, 3.4, 20.6, 33.4, 2.2], [18.6, 1, 24, 30, 2],
  ], { rings: 11, around: 12 })
  s.limb('paint', [[0, 26.6, 8, 6.4], [0, 33, 13, 7.2], [0, 40, 16.4, 5.4], [0, 47, 18.4, 4.2], [0, 50.4, 20, 3.4]], { rings: 7, around: 10, scale: [0.62, 1, 1] })
  s.limb('paint', [[0, 51.6, 17.6, 2], [0, 50.4, 20.6, 4], [0, 46.6, 24.4, 3.4], [0, 42.4, 27.8, 2.3], [0, 39.8, 30.2, 2.2], [0, 38.8, 31.2, 1.4]], { rings: 8, around: 9, scale: [0.74, 1, 1] })
  s.profile('dusk', [[22.6, 53.4], [18, 54.8], [13.4, 51], [9.8, 43.6], [4.4, 35.6], [8, 34], [13, 40], [16, 47], [19.4, 51]], 2, { bevel: 0.6 })
  s.limb('dusk', [[0, 33, -18.4, 1.6], [0, 34.4, -22.4, 2.2], [0, 28, -26.4, 2.8], [0, 17, -27.4, 2.4], [0, 9, -29.4, 0.6]], { rings: 8, around: 7 })
  s.turned('metal', [[2.6, -0.5], [2.9, 0], [2.6, 0.5]], { at: [0, 42.8, 27.4], turn: [2.45, 0, 0], around: 10, scale: [0.8, 1, 1] })

  const hind = (side: number, step: number): Knot[] => [
    [side * 1.8, 30, -13.6, 3.6], [side * 3.6, 24.4, -13.6, 4.4], [side * 3.8, 18.4, -12.4 + step * 0.4, 2.9], [side * 3.8, 13, -17 + step, 1.8], [side * 3.8, 5.6, -16.4 + step, 1.15], [side * 3.8, 3, -15.4 + step, 1.4],
  ]
  bothSides((side) => {
    s.limb('paint', [[side * 1.6, 52.4, 18.8, 1.2], [side * 2, 57, 19.6, 0.25]], { rings: 1, around: 5 })
    s.ball('glass', [0.5, 0.8, 0.8], [side * 2.7, 49, 23], { around: 6 })
    const step = side > 0 ? -3.4 : 1.6
    s.limb('paint', hind(side, step), { rings: 8, around: 7 })
    hoof(s, [side * 3.8, 0, -14.8 + step])
  })
  s.limb('paint', [[-1.8, 26.5, 11.4, 2.8], [-3.6, 20.6, 11, 2.7], [-3.6, 12.6, 11, 1.6], [-3.6, 10.6, 11.2, 1.7], [-3.6, 5, 11, 1.1], [-3.6, 3, 12, 1.4]], { rings: 7, around: 6 })
  hoof(s, [-3.6, 0, 12.6])
  s.limb('paint', [[1.8, 26.2, 12, 2.8], [3.6, 22, 15.4, 2.7], [3.6, 18.4, 20.6, 1.8], [3.6, 16.6, 21.4, 1.7], [3.6, 11.4, 17.6, 1.1], [3.6, 9.6, 17, 1.3]], { rings: 7, around: 6 })
  hoof(s, [3.6, 7, 15], 0.7)
}

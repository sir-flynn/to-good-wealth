import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Point } from '../kit/surfaces'

/** A deck seen from above: square at the stern and rounded towards the bow. */
function deck(half: number, stern: number, bow: number): Point[] {
  const length = bow - stern
  const side: Point[] = [[half * 0.86, stern], [half, stern + 2], [half, stern + length * 0.55], [half * 0.86, stern + length * 0.76], [half * 0.5, stern + length * 0.93]]
  return [...side, [0, bow], ...side.map(([x, z]): Point => [-x, z]).reverse()]
}

/** A motor yacht: a long flared bow, decks stepping forward from the stern and a radar arch. */
export function yacht(s: Sculpture) {
  s.hull('paint', [[-31, 7.2, 2, 8.6], [-22, 8.6, 0, 8.6], [-4, 9, 0, 9], [12, 7.4, 0, 10], [24, 4, 1.4, 11.6], [32, 1.2, 6, 12.8], [36, 0.12, 11.8, 13.4]], { rings: 14, around: 10 })
  s.plan('plaster', deck(7.8, -28.6, 23), 1, { at: [0, 9.8, 0], bevel: 0.3 })
  s.plan('glass', deck(6.4, -17, 17), 3, { at: [0, 11.8, 0], bevel: 0 })
  s.plan('plaster', deck(7.6, -25, 16.6), 1.2, { at: [0, 13.8, 0], bevel: 0.4 })
  s.plan('glass', deck(5.4, -12, 11), 2.8, { at: [0, 15.6, 0], bevel: 0 })
  s.plan('plaster', deck(6.4, -20, 10.6), 1.2, { at: [0, 17.6, 0], bevel: 0.4 })
  s.plan('glass', deck(3.6, -8, 4.6), 2.2, { at: [0, 19, 0], bevel: 0 })
  s.plan('paint', deck(4.8, -14, 5), 1.2, { at: [0, 20.6, 0], bevel: 0.4 })
  s.box('metal', [5.6, 0.9, 2.4], [0, 25.4, -10.6], { radius: 0.4 })
  s.rod('metal', [0, 25, -10.6], [0, 29, -11.4], 0.35)
  bothSides((side) => {
    s.rod('metal', [side * 3.6, 20.8, -6.6], [side * 2.6, 25.4, -10.4], 0.7)
    s.ball('plaster', [1.6, 1.7, 1.6], [side * 2.6, 22.4, -11.4], { around: 8 })
    s.box('glass', [0.8, 1.5, 24], [side * 8.5, 5.8, -8], { radius: 0.3 })
  })
  s.box('metal', [13, 0.9, 4.6], [0, 3, -32], { radius: 0.3 })
}

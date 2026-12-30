import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Finish } from '../kit/finishes'
import type { Point, Section } from '../kit/surfaces'

const FOOT = 21
const HEAD = 70
/** The whole wing is set a little across the boat, and its flap a little further, which opens the slot between them. */
const SET = 0.16
const FLAP_SET = 0.27

/** A slice of the wing at a height: how thick, and how far its edges are before and behind the mast. It leans back and narrows as it rises. */
function slice(y: number, thick: number, front: number, back: number): Section {
  const up = Math.max(0, (y - FOOT) / (HEAD - FOOT))
  const narrow = 1 - 0.55 * up ** 1.6
  const lean = 7 * up
  return [y, thick * narrow, lean - front * narrow, lean + back * narrow, 2]
}

/** Lofted sections run along z, so the wing is built lying down and stood up. */
function wing(s: Sculpture, finish: Finish, [from, to]: Point, [thick, front, back]: readonly [number, number, number], set: number, rings: number, around: number) {
  const heights = Array.from({ length: rings + 1 }, (_, i) => from + ((to - from) * i) / rings)
  s.body(finish, heights.map((y) => slice(y, thick, front, back)), { rings, around, at: [0, 0, 1], turn: [-Math.PI / 2, 0, set] })
}

/** A racing yacht up on her foils: a slim hull clear of the water, two curved foils with a rudder behind, and a tall rigid wing for a sail. */
export function windhover(s: Sculpture) {
  s.hull('paint', [[-29, 5.4, 15.4, 18.6], [-18, 6.6, 13.2, 18.6], [-4, 6.8, 12.2, 18.8], [10, 5.2, 12, 19], [22, 2.8, 12.6, 19], [31, 0.5, 14.4, 18.4]], { rings: 10, around: 9 })
  s.plan('plaster', [[0, 27], [2.4, 19], [4.4, 9], [5.6, -4], [5.4, -18], [4.4, -28], [-4.4, -28], [-5.4, -18], [-5.6, -4], [-4.4, 9], [-2.4, 19]], 0.8, { at: [0, 18.8, 0], bevel: 0.25 })
  wing(s, 'paint', [FOOT, HEAD], [1.9, 6, 5], SET, 5, 12)
  wing(s, 'plaster', [FOOT, HEAD], [1.1, -5.3, 14.6], FLAP_SET, 5, 7)
  for (const y of [FOOT - 0.3, 33, 45, 57]) wing(s, 'dusk', [y, y + 0.8], [2.15, 6.3, 6], SET, 1, 12)
  s.turned('metal', [[1.8, 18.6], [1.8, 20], [1.1, 21.4]], { around: 10, at: [0, 0, 1] })
  s.rod('metal', [0, 18.6, 29], [0, 18.9, 34.4], 0.45)
  s.rod('metal', [0, 18.9, 33.6], [0, 57, 0.4], 0.22)
  s.profile('dusk', [[-27.6, 17], [-23.8, 17], [-24.6, 1], [-27, 1]], 1.1, { bevel: 0.35 })
  s.plan('metal', [[-7, -27.4], [0, -28], [7, -27.4], [7, -25.8], [0, -23.6], [-7, -25.8]], 1, { at: [0, 0.6, 0], bevel: 0.35 })
  bothSides((side) => {
    const across = (outline: readonly Point[]) => outline.map(([x, y]): Point => [side * x, y])
    s.face('dusk', across([[4.6, 17], [9.6, 16.6], [14, 13.6], [16.4, 8], [16.6, 0.8], [14.8, 0.8], [14.4, 7.4], [12.4, 11.8], [8.8, 14.2], [4.6, 14.6]]), 3.4, { at: [0, 0, 4], bevel: 0.5 })
    s.plan('metal', across([[8, 4.4], [15.6, 6.6], [18.6, 5.2], [18.6, 3.4], [15.6, 2], [8, 2.6]]), 1.1, { at: [0, 0.6, 0], bevel: 0.4 })
    s.box('glass', [2.6, 1, 17], [side * 3.4, 19, -14], { radius: 0.4 })
    for (const z of [-15.6, -20.4]) s.ball('paint', [1.5, 1.6, 1.8], [side * 3.4, 20.2, z], { around: 7 })
  })
}

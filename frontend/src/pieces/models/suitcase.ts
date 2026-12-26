import { bothSides, type Sculpture } from '../kit/Sculpture'

/** A travelling case in the old style: leather corners and straps, brass catches and a few labels. */
export function suitcase(s: Sculpture) {
  s.box('paint', [17, 34, 50], [0, 18.4, 0], { radius: 2.6 })
  s.box('metal', [1.2, 34.6, 50.6], [1.6, 18.4, 0], { radius: 0.5 })
  for (const z of [-14.5, 14.5]) {
    s.box('dusk', [18, 35, 4], [0, 18.4, z], { radius: 0.9 })
    bothSides((side) => s.box('metal', [1.2, 4.6, 5.6], [side * 9, 26, z], { radius: 0.5 }))
  }
  s.limb('dusk', [[0, 35.4, -7, 1.2], [0, 40, -6.2, 1.4], [0, 41.6, 0, 1.8], [0, 40, 6.2, 1.4], [0, 35.4, 7, 1.2]], { rings: 10, around: 8 })
  bothSides((side) => {
    s.box('metal', [4.4, 1.6, 3], [0, 36, side * 7], { radius: 0.6 })
    s.box('metal', [5.4, 3, 3.4], [1.6, 34.6, side * 20], { radius: 0.6 })
    for (const y of [4.1, 32.1]) for (const x of [-5, 5]) s.box('dusk', [8.2, 8.2, 8.2], [x, y, side * 21.7], { radius: 2.4 })
    s.turned('plaster', [[4.2, 0], [4.2, 0.4], [0, 0.5]], { at: [side * 8.4, 12, side * 5], turn: [0, 0, -side * Math.PI / 2], around: 16 })
    s.box('plaster', [0.8, 5, 8], [side * 8.5, 24, -side * 4], { radius: 0.3, turn: [side * 0.14, 0, 0] })
  })
}

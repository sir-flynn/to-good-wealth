import { bothSides, type Sculpture } from '../kit/Sculpture'
import type { Point } from '../kit/surfaces'

const ENVELOPE: Point[] = [[4, 17.6], [6.4, 20.6], [10, 25], [14, 30.4], [17.6, 36.4], [19.8, 42.6], [20.2, 48.4], [18.6, 54.6], [15, 60], [9.6, 64], [4, 65.6], [0, 66]]
const GORES = 8

export function balloon(s: Sculpture) {
  const sweep = (Math.PI * 2) / GORES
  for (let i = 0; i < GORES; i++) s.gore(i % 2 ? 'plaster' : 'paint', ENVELOPE, i * sweep, sweep, 3)
  s.turned('dusk', [[4.4, 15.8], [4.7, 15.8], [4.6, 18.4], [4, 18.4]], { around: 16 })
  s.box('dusk', [9, 6.6, 9], [0, 3.3, 0], { radius: 1 })
  s.box('metal', [10, 1.6, 10], [0, 7, 0], { radius: 0.7 })
  s.box('glass', [7.4, 0.5, 7.4], [0, 7.7, 0], { radius: 0.2 })
  s.turned('metal', [[0, 12], [1.6, 12], [1.2, 14.4], [0, 14.4]], { around: 8 })
  bothSides((x) => bothSides((z) => {
    s.rod('metal', [x * 4.2, 7, z * 4.2], [x * 3, 16.6, z * 3], 0.35)
    s.rod('metal', [x * 3.7, 12.4, z * 3.7], [0, 12.8, 0], 0.25)
  }))
}

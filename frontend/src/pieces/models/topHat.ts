import { type Sculpture } from '../kit/Sculpture'

/** Settles the dipped front and back of the brim on the ground. */
const LOW = [0, -1.9, 0] as const

/** A silk top hat: a waisted crown and an oval brim that rolls up at the sides and dips front and back. */
export function topHat(s: Sculpture) {
  s.turned('paint', [[15.6, 4], [15.2, 12], [15.2, 20], [15.9, 29], [17.4, 37], [17.2, 38.4], [16, 39], [0, 39.4]], { around: 30, at: LOW, scale: [0.94, 1, 1.06] })
  s.brim('paint', [[14, 2.2], [20, 2.4], [24.6, 3.8], [25.8, 5.6], [25.2, 6.6], [23.6, 5], [19.6, 3.8], [14, 3.8]], 1.7, { around: 32, at: LOW, scale: [0.96, 1, 1.08] })
  s.turned('dusk', [[16.1, 3.4], [15.7, 11.4], [15, 11.8]], { around: 30, at: LOW, scale: [0.94, 1, 1.06] })
  s.box('dusk', [1.6, 5.4, 9], [15.4, 5.7, 0], { radius: 0.7 })
  s.box('metal', [1, 6.2, 2], [16.2, 5.7, 0], { radius: 0.4 })
}

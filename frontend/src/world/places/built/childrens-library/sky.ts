import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { bearing } from './measures'

/** How many heaped clouds stand far off over the town and the bay. */
const MANY = 15
const [AWAY, RAD] = [9000, Math.PI / 180]
/** Where the sun stands on the morning that shown.ts chooses. */
const SUN = 101

export function sky({ to }: Work) {
  const [position, across, metres]: number[][] = [[], [], []]
  const index = Array.from({ length: MANY }).flatMap((_, i) => {
    // one every so many degrees, low and high by turns, and no two alike
    const sway = (by: number) => Math.sin(i * by + 1)
    const [way, up, broad] = [207 + i * 360 / MANY + sway(2.3) * 5, 7.5 + (i % 2 ? 3.6 : -3.2) + sway(4.1) * 1.4, 16 + sway(5.3) * 4.5]
    const high = broad * (0.4 + sway(3.7) * 0.05)
    const lit = Math.sin((SUN - way) * RAD) // from the right for more than nought
    for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      const [u, v] = bearing(way + x * broad / 2, AWAY)
      position.push(u, Math.tan((up + y * high) * RAD) * AWAY, v)
      across.push(x * broad / high, y)
      metres.push((i + 1) * 7.3, lit)
    }
    return [0, 3, 2, 0, 2, 1].map((n) => i * 4 + n)
  })
  // the name of a kind that is seen through, so that it darkens no corner and lifts no camera
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2), metres: values(metres, 2) }, index), { name: 'own clouds', frame: 'building', finish: 'jet' })
}

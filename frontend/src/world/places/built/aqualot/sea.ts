import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'

/** The sea as one wide dish, which rises a hand's breadth in a hundred metres, so that it never flickers with the sheet of water under it. */
export function sea({ to }: Work) {
  const radii = [0, 30, 80, 160, 320, 700, 1500, 4000, 11_000, 24_000]
  const round = 48
  const position = radii.flatMap((r) => Array.from({ length: round }, (_, i) => [Math.cos(i / round * 2 * Math.PI) * r, 0.05 + r * 0.0005, Math.sin(i / round * 2 * Math.PI) * r]).flat())
  const index = radii.slice(1).flatMap((_, j) => Array.from({ length: round }, (_, i) => {
    const [a, b] = [j * round + i, j * round + (i + 1) % round]
    return [a, b, b + round, a, b + round, a + round]
  }).flat())
  to.add(shapeOf({ position: values(position, 3) }, index), { name: 'open sea', frame: 'building', finish: 'tide', receives: false })
}

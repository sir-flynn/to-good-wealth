import type { Work } from '../kind'
import { Clay, mixed, stand, type Three } from './Clay'
import { FAR_KOPJES, heading, KOPJE } from './measures'

/** A boulder that weather has rounded: nearly a box with soft corners, swollen here and hollowed there. Its middle, half its size each way. */
export function boulder(clay: Clay, [x, y, z]: Three, [a, b, c]: Three, seed: number, sides = 16, colour = '#9d9286') {
  const round = Math.max(6 / Math.min(1, clay.fine), sides * Math.max(1, clay.fine))
  const soft = (value: number, by: number) => Math.sign(value) * Math.abs(value) ** by
  clay.skin('granite', Math.round(round), Math.round(round * 0.6), (p, q, out) => {
    const [t, f] = [p * 6.28318, (q - 0.5) * 3.14159]
    const [dx, dy, dz] = [-soft(Math.sin(t), 0.8) * soft(Math.cos(f), 0.72), soft(Math.sin(f), 0.82), -soft(Math.cos(t), 0.8) * soft(Math.cos(f), 0.72)]
    const swell = 1 + 0.11 * Math.sin(dx * 2.7 + seed) * Math.cos(dz * 2.3 + seed * 1.7) + 0.07 * Math.sin(dy * 4.1 + dx * 2.2 + seed * 2.3) - 0.05 * Math.cos(dz * 5.2 - dy * 3 + seed)
    return out.set(x + dy * a * swell, y + dz * b * swell, z + dx * c * swell) // its poles lie at its sides, where nobody sees them
  }, (_, __, at) => mixed(colour, '#bbab95', 0.1 + 0.5 * Math.max(0, (at.y - y) / b)), [(b + c) * 3.1, a * 3], true)
}

/** Where its boulders lie about its middle, east, up and south, half their size, and how each is turned. The largest lie lowest, and some are split from one another. */
const STONES: [Three, Three, number][] = [
  [[-4.6, 1.5, 1.2], [4.1, 3, 3.2], 0.3], [[2.6, 2, -1], [3.9, 3.6, 3.4], 1.2], [[8, 1, 1.8], [2.9, 2.3, 2.5], 0.7], [[-0.6, 1, 4.4], [3.2, 2.1, 2.3], 2.2],
  [[-2.4, 5.3, 0.4], [2.5, 1.8, 2.1], 0.9], [[1.8, 6.2, -0.4], [1.9, 1.6, 1.7], 2], [[-8.6, 0.6, -1], [2.1, 1.5, 1.8], 1.6], [[5.4, 4.5, 1.4], [1.7, 1.3, 1.5], 0.2],
]

/** A heap of granite in the grass to the south-east, older than anything near it, with what grows in its cracks. */
export function kopjes({ to, at, whole, detail, plant }: Work) {
  const clay = new Clay(whole ? 1.1 : detail.shadows ? 0.66 : 0.5)
  const [u, v] = KOPJE
  const low = Math.min(...[[-9, 0], [9, 0], [0, -6], [0, 6]].map(([a, b]) => at(u + a, v + b)))
  STONES.forEach(([[x, y, z], size, turn], i) => clay.within(stand([u + x, low + y, v + z], turn), () => boulder(clay, [0, 0, 0], size, i * 1.9, 24)))
  for (let i = 0; i < (whole ? 26 : 9); i++) { // what has broken off lies round its foot
    const a = i * 2.4
    const [x, z] = [u + Math.sin(a) * (9.5 + (i % 5) * 1.3), v + Math.cos(a) * (6.6 + (i % 4) * 1.1)]
    const size = 0.35 + (i * 7 % 10) * 0.09
    boulder(clay, [x, at(x, z) + size * 0.2, z], [size * 1.3, size * 0.8, size], i, 9)
  }
  // a candelabra: a stem, and arms that all turn upwards to one height
  const green = (_: number, round: number) => mixed('#4c5f3a', '#8a9a5c', Math.abs(Math.sin(round * 12.6)))
  const [x, z] = [u - 7.2, v + 3.4]
  clay.within(stand([x, at(x, z), z]), () => {
    clay.tube('plain', [[0, -0.3, 0, 0.24], [0.05, 1.3, 0, 0.18], [0, 1.9, 0, 0.16]], '#6b5d4a', 9, 5, [0, 0, 1])
    for (let i = 0; i < 17; i++) {
      const [a, far, foot] = [i * 2.4, 0.4 + (i % 4) * 0.34, 1.3 + (i % 3) * 0.25]
      const [p, q] = [Math.sin(a), Math.cos(a)]
      clay.tube('plain', [[0, foot, 0, 0.1], [p * far * 0.75, foot + 0.35, q * far * 0.75, 0.095], [p * far, foot + 1, q * far, 0.095], [p * far * 1.05, 3.9 - far * 0.45 - (i % 5) * 0.12, q * far * 1.05, 0.05]], green, 8, 9)
    }
  })
  clay.raise(to, 'own kopje')
  plant('olive', [{ at: [u + 0.4, v + 1.6], y: low + 3.6, high: 5, wide: 2.7 }, { at: [u + 11.5, v - 2.4], high: 3.2 }, { at: [u - 9.4, v - 3.4], high: 2.6 }], 2)
  for (const { at: spot, size } of FAR_KOPJES) {
    const far = new Clay(whole ? 0.6 : 0.4)
    far.within(stand([spot[0], at(...spot), spot[1]], heading(size * 90), size), () => STONES.slice(0, 6).forEach(([[a, b, c], half, turn], i) => far.within(stand([a * 1.2, b, c * 1.2], turn), () => boulder(far, [0, 0, 0], half, i * 2.3 + size, 12))))
    far.raise(to, 'far kopje', { casts: false })
  }
}

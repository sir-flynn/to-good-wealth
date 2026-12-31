// Two hills: three terraces under a ridge, and a mount with its streets wound round it.
import { noise, smooth } from '../../../src/scene/town/kit/sums'
import { arc, bent, box, isle, join, ragged } from './land'
import { plot, row } from './rows'
import { boat, street, type Sketch } from './sketch'

export function terraces(): Sketch {
  const seed = 31
  const n = noise(seed)
  const quay = box(-9, 35, 15, 8, 2)
  const hills = ragged(isle(0, -4, 59, 38.5, 2.6), seed, 2.6)
  const field = join(hills, quay, 2.5)
  const curl = 0.0026
  const up = (x: number, z: number) => z + x * x * curl
  const ground = (x: number, z: number) => 0.5 + 1.2 * smooth(0, 5, field(x, z)) + (6 * smooth(9, 4, up(x, z)) + 5.6 * smooth(-13, -17.5, up(x, z))) * smooth(-1, 6, field(x, z)) + 0.35 * n(x * 0.1, z * 0.1) * smooth(26, 18, z)
  const [low, middle, high] = [bent(24.2, 49, curl), bent(1.8, 48, curl), bent(-19.8, 38, curl)]
  const a = row(low, { off: 2.7, start: 4.5, widths: [15.5, 15.5, -4, 15.5, 15.5, 15.5], gap: 2, deep: 11.5 })
  const b = row(middle, { off: 2.6, start: 3, widths: [15.5, 15.5, -4, 15.5, 15.5, 11], gap: 2, deep: [11.5, 11.5, 11.5, 11.5, 10] })
  return {
    character: 'hill', name: 'terraces', seed, field, stone: (x, z) => quay(x, z) + 3, ground,
    streets: [street(low, 4.6), street(middle, 4.4), street(high, 4)],
    squares: [{ edge: [[-23, 27], [5, 27], [5, 41.5], [-23, 41.5]], from: 'town' }],
    blocks: [...a, ...b.slice(0, 4), ...row(high, { off: 2.3, start: 7.4, widths: [14.6, 14.6, -16.4, 14.6], gap: 1.8, deep: 11 })],
    home: { ...b[4], wide: 10, deep: 9 }, old: [plot(21, 34.6, -8, 8, 7), plot(32.5, 31, -20, 8, 7), plot(-34, 33, 20, 8, 7)],
    landmark: plot(39.5, -24, -12, 10, 10),
    works: {
      'stair-and-terrace': { line: [[-9.6, 27], [-9.6, 20.8], [-9.6, 4], [-9.6, -1.5], [-9.6, -18]], wide: 3.4 }, funicular: { line: [[53, 14], [47, -15]], wide: 3.4 }, 'domed-hall': { plot: plot(9.4, -22.2, 0, 14.5, 13.5) },
    },
    boats: [boat('fishing', 9.4, 38.6, 10), boat('sail', -28.4, 40, 170), boat('row', 1, 45, 90), boat('row', -14, 45, 80, 'town'), boat('sail', 14.6, 43, 20, 'city')],
    flag: [1.6, 39.6], stalls: [[-18, 33], [-13, 35.6], [-3, 33.4]],
  }
}

export function mount(): Sketch {
  const seed = 37
  const n = noise(seed)
  const [top, squash] = [-23, 0.92]
  const quay = box(0, 37.5, 15, 6.5, 2)
  const field = join(ragged(isle(0, -3, 59, 40, 2.4), seed, 2.4), quay, 2.5)
  const out = (x: number, z: number) => Math.hypot(x, (z - top) / squash)
  const ground = (x: number, z: number) => {
    const q = out(x, z)
    return 0.5 + 1.2 * smooth(0, 5, field(x, z)) + (6 * smooth(47.4, 42.6, q) + 5.2 * smooth(27.6, 23, q) + 3.4 * smooth(13, 9, q)) * smooth(-1, 6, field(x, z)) + 0.35 * n(x * 0.1, z * 0.1)
  }
  const ring = (radius: number, half: number) => arc(0, top, radius, radius * squash, -half, half)
  const [low, middle, high] = [ring(61.4, 53), ring(41, 74), ring(21.2, 78)]
  const c = row(high, { off: 2.2, start: 6, widths: [13.4, 9, 13.4], gap: 4.8, deep: [9.4, 7, 9.4] })
  return {
    character: 'hill', name: 'mount', seed, field, stone: (x, z) => quay(x, z) + 3, ground,
    streets: [street(low, 4.6), street(middle, 4.2), street(high, 3.6)],
    squares: [{ edge: [[-13, 36], [13, 36], [13, 43], [-13, 43]], from: 'town' }],
    blocks: [...row(low, { off: 2.7, start: 2.4, widths: [14.6, 14.6, 14.6, -1.2, 14.6, 14.6, 14.6], gap: 3.4, deep: 10.6 }), ...row(middle, { off: 2.4, start: 4.4, widths: [14.2, 14.2, -0.6, 14.2, 14.2], gap: 6.6, deep: 9.8 }), c[0], c[2]],
    home: { ...c[1], wide: 9, deep: 7 }, old: [plot(-30, 33, 25, 8, 7), plot(31, 33, -25, 8, 7), plot(-51, -2, 60, 8, 7)],
    landmark: plot(33, -29, -15, 10, 10),
    works: {
      'stair-and-terrace': { line: [[0, 36], [0, 31.4], [0, 19], [0, 12.7], [0, 1], [0, -5]], wide: 3.4 }, funicular: { line: [[27.6, 22.6], [18, -4]], wide: 3.2 }, 'domed-hall': { plot: plot(0, -18.4, 0, 14, 13.5) },
    },
    boats: [boat('fishing', 19, 41, 10), boat('sail', -20, 42.6, 175), boat('row', -5, 46.2, 90), boat('row', 6, 46.2, 85, 'town')], flag: [10.8, 41.4], stalls: [[-9, 39.4], [-4.6, 40.6], [5.4, 39.6]],
  }
}

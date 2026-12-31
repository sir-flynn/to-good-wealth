// Two market towns: a square open to its quay, and a broad street climbing from the water to the church.
import { noise, smooth } from '../../../src/scene/town/kit/sums'
import { box, curve, isle, join, ragged } from './land'
import { plot, row } from './rows'
import { boat, street, type Sketch } from './sketch'

export function marketSquare(): Sketch {
  const seed = 71
  const n = noise(seed)
  const quay = box(0, 31, 33, 8, 1.4)
  const land = ragged(isle(0, -5, 59, 38.5, 2.7), seed, 2.4)
  const field = join((x, z) => Math.min(land(x, z), 35 - z), quay, 2)
  const ground = (x: number, z: number) => 0.5 + 1.3 * smooth(0, 5, field(x, z)) + 1.6 * smooth(4, -8, z) + 2 * smooth(-20, -28, z) + 0.3 * n(x * 0.07, z * 0.07) * smooth(26, 16, z)
  const [back, rear] = [curve([[-47, -4], [-24, -5.4], [0, -6], [24, -5.4], [47, -4]]), curve([[-42, -23.6], [-20, -25], [0, -25.4], [20, -25], [42, -23.6]])]
  const third = row(back, { off: 2.6, start: 2.4, widths: [15.4, 15.4, -17, 15.4, 15.4], gap: 2, deep: 12 })
  return {
    character: 'market', name: 'square', seed, field, stone: (x, z) => quay(x, z) + 3, ground,
    streets: [street(back, 4.6), street(rear, 4), street(curve([[-50, 25], [-34, 26], [-20, 26]]), 4), street(curve([[20, 26], [34, 26], [50, 25]]), 4), street([[-18.4, 26], [-18.4, -4]], 3.8), street([[18.4, 26], [18.4, -4]], 3.8)],
    squares: [{ edge: [[-16.4, -2.8], [16.4, -2.8], [16.4, 24], [-16.4, 24]], from: 'hamlet' }, { edge: [[-31, 24.6], [31, 24.6], [31, 38], [-31, 38]], from: 'town' }],
    blocks: [...third, plot(-21, 14.4, 90, 14.6, 9.4), plot(21, 14.4, -90, 14.6, 9.4), plot(-41.6, 22.6, 5, 16, 11.6), plot(41.6, 22.6, -5, 16, 11.6), ...row(rear, { off: 2.2, start: 9, widths: [15.4, 15.4, 15.4, 15.4], gap: 1.8, deep: 10.6 })],
    home: plot(39.6, 6.6, -3, 10.4, 8), old: [plot(-52, 7, 40, 7.6, 6.6), plot(-33.8, 5.6, 0, 7.6, 6), plot(51.6, 5.4, -40, 7.6, 6.6)],
    landmark: plot(-6.6, 11, 0, 11, 8),
    works: {
      'covered-market': { plot: plot(8.8, 11.6, 0, 11.6, 8.4) }, 'corn-exchange': { plot: plot(24.4, 34, 0, 9.6, 7) }, 'tram-loop': { line: [[-18.4, 25.4], [-18.4, -4.6], [18.4, -4.6], [18.4, 25.4], [-18.4, 25.4]], wide: 3 }, guildhall: { plot: plot(0, -9, 0, 14, 12) },
    },
    boats: [boat('fishing', -20, 41, 90), boat('fishing', 9, 41, -90), boat('sail', -5, 40.8, 90), boat('row', 22, 40.2, 90), boat('row', -29, 40.2, 90, 'town'), boat('fishing', 32, 43, 60, 'city')], flag: [-1, 36], stalls: [[-10, 18.6], [-4.8, 20.4], [0.6, 18.4], [6, 20.4], [11, 18.4]],
  }
}

export function highStreet(): Sketch {
  const seed = 73
  const n = noise(seed)
  const quay = box(0, 32, 30, 8, 1.4)
  const land = ragged(isle(0, -4, 59, 39.5, 2.6), seed, 2.4)
  const field = join((x, z) => Math.min(land(x, z), 36 - z), quay, 2)
  const ground = (x: number, z: number) => 0.5 + 1.3 * smooth(0, 5, field(x, z)) + 7.4 * smooth(25, -22, z) + 0.3 * n(x * 0.07, z * 0.07) * smooth(26, 16, z)
  return {
    character: 'market', name: 'high street', seed, field, stone: (x, z) => quay(x, z) + 3, ground,
    streets: [street([[0, 28], [0, -19]], 10), street(curve([[-50, 24], [-30, 26.4], [0, 27.4], [30, 26.4], [50, 24]]), 4.4), street([[-51, 3.4], [-19.4, 3.4]], 3.8), street([[19.4, 3.4], [51, 3.4]], 3.8), street(curve([[-44, -15.4], [-20, -17.4], [0, -18.4], [20, -17.4], [44, -15.4]]), 4.2)],
    squares: [{ edge: [[-28, 27], [28, 27], [28, 39], [-28, 39]], from: 'town' }],
    blocks: [
      plot(-6, 16.4, 90, 15, 11), plot(6, 16.4, -90, 15, 11), plot(-6, -5.6, 90, 15, 11), plot(6, -5.6, -90, 15, 11), plot(-26.6, 23.2, 3, 15.4, 12.6), plot(-43.6, 21.4, 6, 14.6, 11.6), plot(26.6, 23.2, -3, 15.4, 12.6), plot(43.6, 21.4, -6, 14.6, 11.6),
      plot(-26.8, 1, 0, 15.4, 12), plot(26.8, 1, 0, 15.4, 12), plot(-44, 1, 0, 15, 11.6), plot(44, 1, 0, 15, 11.6),
    ],
    home: plot(-28.6, -20.4, 6, 10.4, 9), old: [plot(-40.4, -18.6, 14, 8, 7), plot(41.4, -18.6, -14, 8, 7), plot(-17.4, -21.6, 3, 7.6, 7)],
    landmark: plot(18.4, -21.4, -4, 12, 11),
    works: {
      'covered-market': { plot: plot(19.4, 37.4, 0, 14, 7.6) }, 'corn-exchange': { plot: plot(-20, 37.4, 0, 11, 7.6) }, 'tram-loop': { line: curve([[-49, 24.2], [-30, 26.6], [0, 27.6], [30, 26.6], [49, 24.2]]), wide: 3 }, guildhall: { plot: plot(0, -21.6, 0, 14, 13) },
    },
    boats: [boat('fishing', -16, 42, 90), boat('fishing', 6, 42, -90), boat('sail', -4, 41.8, 90), boat('row', 20, 41.2, 90), boat('row', -26, 41.2, 90, 'town'), boat('sail', 32, 43, 60, 'city')], flag: [0, 37], stalls: [[-2.9, 22], [2.9, 18.6], [-2.9, 14], [2.9, 10.4], [-2.9, 6], [2.9, 2.4]],
  }
}

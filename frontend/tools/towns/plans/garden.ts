// Two garden towns: a crescent open to the water, and a square with a garden in it.
import { noise, smooth } from '../../../src/scene/town/kit/sums'
import { arc, box, curve, cut, ellipse, isle, join, ragged } from './land'
import { plot, row } from './rows'
import { boat, street, type Sketch } from './sketch'

export function crescent(): Sketch {
  const seed = 53
  const n = noise(seed)
  const bay = ellipse(0, 52, 17, 14)
  const field = cut(ragged(isle(0, -1, 59, 43), seed, 2.2), bay, 4)
  const ground = (x: number, z: number) => 0.5 + 1.2 * smooth(0, 5, field(x, z)) + 2.6 * smooth(26, 4, z) + 2.2 * smooth(-20, -28, z) + 0.3 * n(x * 0.07, z * 0.07)
  const inner = arc(0, 23, 31.4, 31, 248, 112)
  const outer = arc(0, 23, 50, 49, 222, 138)
  const left = row(curve([[-49, 31], [-34, 34.6], [-15, 34]]), { off: 2.5, start: 2.4, widths: [14, 14], gap: 3.6, deep: 11 })
  const right = row(curve([[15, 34], [34, 34.6], [49, 31]]), { off: 2.5, start: 1, widths: [14, 14], gap: 3.6, deep: 11 })
  return {
    character: 'garden', name: 'crescent', seed, field, stone: (x, z) => Math.min(bay(x, z) + 5, 5), ground,
    streets: [street(inner, 4.4), street(outer, 4), street(curve([[-49, 31], [-34, 34.6], [-15, 34]]), 3.8), street(curve([[49, 31], [34, 34.6], [15, 34]]), 3.8), street(curve([[-15, 34], [-6, 31.6], [6, 31.6], [15, 34]]), 3.8)],
    lawns: [arc(0, 23, 28.4, 28, 250, 110, 24)],
    blocks: [...row(inner, { off: 2.7, start: 1, widths: [15.5, 15.5, 15.5, 15.5], gap: 1.6, deep: 11.6 }), ...row(outer, { off: 2.3, start: 1.2, widths: [15.5, 15.5, 15.5, 15.5], gap: 1.8, deep: 11 }), left[0], left[1], right[0], right[1]],
    home: plot(48.6, 11.6, -42, 10, 9), old: [plot(-50.4, 13, 48, 8, 7), plot(-46.6, 0.8, 50, 8, 7), plot(47.4, -2.4, -52, 8, 7)],
    landmark: plot(11, 23, 0, 8.4, 8.4),
    works: {
      'pump-room': { plot: plot(-12.6, 21, 8, 13, 6.6) }, crescent: { line: arc(0, 23, 33.5, 33, 246, 114, 34), wide: 1 }, 'garden-tram': { line: curve([[-49, 31.2], [-34, 34.8], [-15, 34.2], [-6, 31.8], [6, 31.8], [15, 34.2], [34, 34.8], [49, 31.2]]), wide: 3 },
      'palm-house': { plot: plot(0, 4.6, 0, 17, 8) },
    },
    boats: [boat('sail', -5.4, 43, 10), boat('row', 6.6, 42.6, -20), boat('row', 10, 46, 80), boat('sail', 1.4, 47, 90, 'town')], piers: [{ a: [0, 37], b: [0, 44], from: 'hamlet' }], flag: [-9.6, 36.6],
  }
}

export function gardenSquare(): Sketch {
  const seed = 59
  const n = noise(seed)
  const quay = box(12, 35, 14, 7, 2)
  const field = join(ragged(isle(0, -2, 59, 41.5), seed, 2.4), quay, 2.5)
  const ground = (x: number, z: number) => 0.5 + 1.2 * smooth(0, 5, field(x, z)) + 2.4 * smooth(26, 0, z) + 1.4 * smooth(-16, -28, z) + 0.3 * n(x * 0.07, z * 0.07)
  return {
    character: 'garden', name: 'garden square', seed, field, stone: (x, z) => quay(x, z) + 3, ground,
    streets: [street([[-17.6, 24], [-17.6, -13.6]], 4.4), street([[-19.6, -13.6], [19.6, -13.6]], 4.4), street([[17.6, -13.6], [17.6, 24]], 4.4), street(curve([[-52, 18], [-36, 22.6], [-18, 24], [18, 24], [36, 22.6], [52, 18]]), 4.4), street([[-52, -1.4], [-33.5, -1.4]], 3.6), street([[33.5, -1.4], [52, -1.4]], 3.6), street(curve([[-40, -28.6], [-20, -30], [20, -30], [40, -28.6]]), 3.6)],
    lawns: [[[-14.6, -10.6], [14.6, -10.6], [14.6, 21], [-14.6, 21]]], squares: [{ edge: [[1, 26], [23, 26], [23, 41], [1, 41]], from: 'town' }],
    blocks: [
      plot(-20.6, 14, 90, 15.4, 11.6), plot(-20.6, -3.4, 90, 15.4, 11.6), ...row([[-27, -13.6], [27, -13.6]], { off: 2.7, start: 2.4, widths: [15.4, 15.4, 15.4], gap: 1.6, deep: 11 }),
      plot(20.6, -3.4, -90, 15.4, 11.6), plot(20.6, 14, -90, 15.4, 11.6), plot(-42.4, 15.6, 17, 14, 10.2), plot(42.4, 15.6, -17, 14, 10.2), plot(-43.4, -3.8, 0, 15.6, 11.6), plot(43.4, -3.8, 0, 15.6, 11.6), plot(-18, 35.8, 3, 14.6, 8.4),
    ],
    home: plot(-37.6, 34.4, 16, 10, 8.6), old: [plot(35, 34.4, -14, 8, 7), plot(-35.4, -19.4, 16, 8, 7), plot(36, -19.4, -16, 8, 7)],
    landmark: plot(0, 14.4, 0, 9, 9),
    works: {
      'pump-room': { plot: plot(33, 37, -8, 12.6, 6.6) }, crescent: { line: [[-20.4, 23], [-20.4, -16], [20.4, -16], [20.4, 23]], wide: 1 },
      'garden-tram': { line: curve([[-51, 18.4], [-36, 22.8], [-18, 24.2], [18, 24.2], [36, 22.8], [51, 18.4]]), wide: 3 }, 'palm-house': { plot: plot(0, -1, 0, 17, 8) },
    },
    boats: [boat('sail', -5.4, 44.6, 80), boat('fishing', 14, 44.6, 90), boat('row', 28.6, 41, 10), boat('row', -10, 46, 95, 'town')], flag: [3.4, 38.8], stalls: [[8, 34], [13, 36.4], [18, 34.2]],
  }
}

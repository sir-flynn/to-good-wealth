// Two canal towns: where two canals meet, and a canal bent round an island of its own.
import { noise, smooth } from '../../../src/scene/town/kit/sums'
import { arc, beside, curve, cut, isle, join, ragged, strip } from './land'
import { plot, row } from './rows'
import { boat, street, type Sketch } from './sketch'

export function crossing(): Sketch {
  const seed = 41
  const n = noise(seed)
  const main = curve([[-68, 20], [-34, 18.6], [-4, 19.6], [26, 18], [68, 21]])
  const side = curve([[7, 20], [7, 4], [6, -14], [8, -32], [9, -52]])
  const water = join(strip(main, 4.3), strip(side, 3.7))
  const field = cut(ragged(isle(0, -1, 59, 42.5), seed, 2.4), water, 0.7)
  const ground = (x: number, z: number) => 0.4 + 1.1 * smooth(0, 5, Math.max(field(x, z), water(x, z) > -3 ? 5 : 0)) + 1.3 * smooth(-4, -9, z) + 1.3 * smooth(-22, -27, z) + 0.3 * n(x * 0.07, z * 0.07) * smooth(8, 14, -water(x, z))
  const north = beside(main, 7)
  const [second, third] = [bent(-7.6), bent(-25.4)]
  const west = row(north, { off: 2.8, start: 15.5, widths: [15, 15.5, 10.5], gap: 2, deep: [12.4, 12.4, 10] })
  return {
    character: 'canal', name: 'crossing', seed, field, stone: (x, z) => water(x, z) + 3, ground,
    streets: [street(north.filter(([x]) => x > -52 && x < 53), 4.4), street(second, 4), street(third, 3.8), street(beside(side, 5.6).slice(4, 38), 2.6), street(beside(side, -5.6).slice(4, 38), 2.6), street(beside(main, -6.4).filter(([x]) => x > -48 && x < 48), 3)],
    blocks: [west[0], west[1], ...row(north, { off: 2.8, start: 82, widths: [15.5, 15.5], gap: 2, deep: 12.4 }), ...row(second, { off: 2.4, start: 1.6, widths: [14, 14.4, 14], gap: 2, deep: 12.4 }), ...row(second, { off: 2.4, start: 64.6, widths: [15.2, 15.2], gap: 2, deep: 12.4 }), ...row(third, { off: 2.2, start: 15, widths: [15, 15], gap: 2, deep: 11 }), ...row(third, { off: 2.2, start: 67, widths: [15.5], deep: 11 })],
    home: plot(-30, 38.6, 6, 11, 9), old: [plot(-43, 33.6, 18, 8, 7), plot(23.4, 39, -4, 8, 7), plot(39, 35.6, -14, 8, 7)],
    landmark: { ...west[2], wide: 10, deep: 9.6 },
    works: {
      'second-bridge': { line: [[25.6, 25], [25.6, 11.6]], wide: 3.8, over: true }, 'arcaded-front': { line: beside(main, 5.5).filter(([x]) => x > -45 && x < -12), wide: 2.6 },
      galleria: { line: [[6.4, 3], [6.3, -19]], wide: 11.4, over: true },
    },
    boats: [boat('barge', -34, 20.6, 91), boat('barge', 38, 20.4, 92), boat('row', 7, 11, 0), boat('row', -5, 17.6, 95), boat('row', 50, 17.6, 90), boat('barge', -8, 21.8, 88, 'town'), boat('row', 6.4, -23, 5), boat('barge', 15, 16.6, 95, 'city')],
    bridges: [{ a: [-19, 12.2], b: [-19, 25.6], from: 'hamlet' }, { a: [0.6, -8], b: [13, -8], from: 'hamlet' }], flag: [2.6, 14.4],
    open: [[[-10, 24], [6, 24], [8, 44], [-8, 44]]],
  }
  function bent(z: number): [number, number][] { return [[-49, z], [49, z]] }
}

export function ringCanal(): Sketch {
  const seed = 43
  const n = noise(seed)
  const main = arc(0, 36, 27, 26, 285, 75)
  const water = strip(main, 4)
  const field = cut(ragged(isle(0, -1, 59, 42.5), seed, 2.2), water, 0.7)
  const from = (x: number, z: number) => Math.hypot(x / 27, (z - 36) / 26)
  const ground = (x: number, z: number) => 0.4 + 1.1 * smooth(0, 5, Math.max(field(x, z), water(x, z) > -3 ? 5 : 0)) + 1.6 * smooth(1.76, 1.95, from(x, z)) + 0.3 * n(x * 0.07, z * 0.07) * smooth(8, 14, -water(x, z))
  const outer = arc(0, 36, 34, 33, 262, 98)
  const far = arc(0, 36, 51.6, 50.4, 232, 128)
  const across = (angle: number): { a: [number, number]; b: [number, number] } => {
    const [s, c] = [Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)]
    return { a: [s * 20.6, 36 + c * 19.6], b: [s * 33.4, 36 + c * 32.4] }
  }
  const ring = row(outer, { off: 2.7, start: 2.4, widths: [14.5, 15, 15, 15, 14.5], gap: 2.6, deep: [11, 11.6, 11.6, 11.6, 11] })
  return {
    character: 'canal', name: 'ring', seed, field, stone: (x, z) => water(x, z) + 3, ground,
    streets: [street(outer, 4.4), street(far, 4), street([[-16, 32.4], [16, 32.4]], 4)],
    squares: [{ edge: [[-13, 34], [13, 34], [13, 40.6], [-13, 40.6]], from: 'town' }],
    blocks: [...row([[-16, 32.4], [16, 32.4]], { off: 2.4, start: 2.2, widths: [13, 13], gap: 1.6, deep: 9 }), ...ring, ...row(far, { off: 2.3, start: 1.4, widths: [14.5, 15, 15, 15, 14.5], gap: 2, deep: 10.6 })],
    home: plot(-40, 36, 16, 10.5, 9), old: [plot(-50.5, 27, 30, 8, 7), plot(37.6, 37.4, -12, 8, 7), plot(48, 31, -24, 8, 7)],
    landmark: plot(0, -28.6, 0, 11, 10),
    works: {
      'second-bridge': { line: [across(222).a, across(222).b], wide: 3.8, over: true }, 'arcaded-front': { line: arc(0, 36, 32.4, 31.4, 214, 146, 20), wide: 2.6 },
      galleria: { line: [[16.6, 13.2], [22.8, 22.6]], wide: 11, over: true },
    },
    boats: [boat('barge', -20.6, 19, -40), boat('barge', 11, 12.2, 65), boat('row', -9, 11.4, 70), boat('row', 26, 30, 170), boat('row', -26.6, 32, 5), boat('barge', 26.2, 40, 175, 'city'), boat('sail', 0, 45, 90, 'town')],
    bridges: [{ ...across(196), from: 'hamlet' }, { ...across(133), from: 'hamlet' }], flag: [11, 38.6], stalls: [[-9, 36.6], [-4, 38.4], [4, 36.8]],
  }
}

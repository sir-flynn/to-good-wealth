// Two harbours: houses in a ring round a basin, and one long quay behind two moles.
import { smooth } from '../../../src/scene/town/kit/sums'
import { arc, bent, box, curve, cut, ellipse, isle, join, ragged, strip } from './land'
import { noise } from '../../../src/scene/town/kit/sums'
import { plot, row } from './rows'
import { boat, street, type Sketch } from './sketch'

export function basin(): Sketch {
  const seed = 11
  const n = noise(seed)
  const cove = ellipse(0, 31, 18, 17)
  const arms = [strip([[-26, 36], [-19, 40], [-12.5, 41.5]], 3.4), strip([[26, 36], [19, 40], [12.5, 41.5]], 3.4)]
  const moles = join(arms[0], arms[1])
  const hills = ragged(isle(0, -1, 59, 42.5), seed, 2.4)
  const field = join(cut(hills, cove, 0.8), moles, 1)
  const stone = join(join(ellipse(0, 31, 21.5, 20.5), moles), (x, z) => (z > 38 ? 3 : -9) - Math.abs(x) * 0.2)
  const ground = (x: number, z: number) => {
    const out = -cove(x, z)
    return 0.5 + 1.2 * smooth(0, 5, field(x, z)) + 5.2 * smooth(14, 26, out) + 3.6 * smooth(34, 46, out) + 0.4 * n(x * 0.07, z * 0.07) * smooth(20, 26, out)
  }
  const quay = arc(0, 31, 21.6, 20.6, 264, 96)
  const upper = arc(0, 31, 41.2, 39, 247, 113)
  const back = bent(-26.4, 30, 0.001)
  const outer = row(upper, { off: 2.7, start: 1, widths: [14.5, 15.5, 15.5, 15.5, 15.5, 11], gap: 2, deep: [11.5, 12.5, 12.5, 12.5, 12.5, 10] })
  return {
    character: 'harbour', name: 'basin', seed, field, stone, ground,
    streets: [street(quay, 5), street(upper, 4.4), street(back, 4), street(curve([[2, 8.5], [1, 0], [2, -8]]), 3, 'steps'), street(curve([[36, 12], [36, 24], [33, 32]]), 3.6), street(curve([[-37, 12], [-37, 22], [-34, 29]]), 3.6)],
    blocks: [...row(quay, { off: 2.9, start: 1.5, widths: [14.5, 15, 15, 14.5], gap: 2.4, deep: [11, 12, 12, 11] }), ...outer.slice(0, 5), ...row(back, { off: 2.4, start: 5, widths: [15.5, 15.5, 15.5], gap: 2, deep: 11 })],
    home: { ...outer[5], wide: 10, deep: 9.5 }, old: [plot(28.5, 31.5, -30, 8, 7), plot(-29, 27.5, 25, 7.5, 7), plot(-45, 23, 20, 8, 7)],
    landmark: plot(-36, 36.5, 15, 10, 10),
    works: {
      'fish-market': { plot: plot(23.8, 38.6, 12, 12, 6.5) }, 'customs-house': { plot: plot(37.5, 37, 5, 10.5, 9) },
      'quay-tram': { line: arc(0, 31, 21.6, 20.6, 256, 104), wide: 3 }, 'harbour-arch': { line: [[-11.6, 41.8], [11.6, 41.8]], wide: 5, high: 1.7, over: true },
    },
    boats: [boat('fishing', -13, 24, 28), boat('fishing', 13.4, 25, -25), boat('row', -3, 17, 80), boat('sail', 4, 27, 40), boat('row', 9, 19.4, 130), boat('row', -7.4, 34, 10), boat('sail', -5, 23, -20, 'town'), boat('fishing', 7.6, 35, 160, 'city')],
    piers: [{ a: [2.6, 13.2], b: [2.6, 21.5], from: 'hamlet' }], flag: [-12.8, 41.6], open: [[[-6, -8], [6, -8], [5, 10], [-5, 10]]],
  }
}

export function longQuay(): Sketch {
  const seed = 23
  const n = noise(seed)
  const right = curve([[44, 15], [49, 26], [41, 36], [24, 40], [11, 40]])
  const left = curve([[-44, 15], [-48, 25], [-40, 34], [-26, 38], [-14, 39]])
  const moles = join(strip(right, 2.6), strip(left, 2.4))
  const quay = box(0, 9, 50, 10, 1.2)
  const hills = ragged(isle(0, -13, 59, 31.5, 2.5), seed, 2.4)
  const field = join(join((x, z) => Math.min(hills(x, z), 17 - z), quay, 1.5), join(moles, join(ellipse(12, 40, 4.2, 4.2), ellipse(-14, 39, 4, 4))), 1)
  const stone = join(join((x, z) => quay(x, z) + 3, (x, z) => moles(x, z) + 2), join(ellipse(12, 40, 6, 6), ellipse(-14, 39, 6, 6)))
  const ground = (x: number, z: number) => 0.5 + 1.2 * smooth(0, 5, field(x, z)) + 3.4 * smooth(0.5, -4.5, z) + 3.6 * smooth(-17, -23, z) + 0.35 * n(x * 0.07, z * 0.07) * smooth(4, 0, z)
  const front: [number, number][] = [[-49.4, 14], [49.4, 14]]
  const middle = bent(-3.2, 47, 0.0022)
  const top = bent(-21.4, 38, 0.002, -2)
  const [a, b, c] = [row(front, { off: 2.9, start: 1, widths: [14.5, 13, 14.5, -3.4, 14.5, 10.8, 14.5], gap: 1.7, deep: [12, 8.5, 12, 12, 9.5, 12] }), row(middle, { off: 2.6, start: 5, widths: [15, 16, 15.5, 16, 15], gap: 2.2, deep: 12.4 }), row(top, { off: 2.3, start: 13, widths: [15, 15.5, 15], gap: 2.2, deep: 11 })]
  return {
    character: 'harbour', name: 'long quay', seed, field, stone, ground,
    streets: [street(front, 5), street(middle, 4.4), street(top, 4), street([[-1.6, 12], [-1.6, -2]], 3, 'steps'), street(curve([[33, -5], [35, -12], [31, -21]]), 3, 'steps')],
    blocks: [a[0], a[2], a[3], a[5], ...b, ...c], home: plot(46, -15, -20, 10, 9),
    old: [plot(-46.5, -14, 25, 8, 7), plot(-27.5, -25, 12, 8, 7), plot(38.6, -28, -20, 8, 7)],
    landmark: plot(32, -31, 0, 9.5, 9),
    works: {
      'fish-market': { plot: a[1] }, 'customs-house': { plot: a[4] },
      'quay-tram': { line: [[-48, 14.4], [48, 14.4]], wide: 3 }, 'harbour-arch': { line: [[-12.6, 39.2], [10.6, 40]], wide: 5, high: 1.7, over: true },
    },
    boats: [boat('fishing', -21, 21.4, 90), boat('fishing', 5, 21.4, -90), boat('row', 16, 20.6, 90), boat('sail', 27, 21.2, 90), boat('row', -34, 26, 40), boat('sail', -3, 31, 30), boat('row', 13, 30, 110), boat('fishing', 33, 29, 20, 'town'), boat('sail', -25, 30, 200, 'city')],
    piers: [{ a: [-9, 18.5], b: [-9, 30], from: 'hamlet' }], flag: [-0.5, 17.4],
  }
}

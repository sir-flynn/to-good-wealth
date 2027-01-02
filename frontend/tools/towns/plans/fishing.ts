// Two fishing villages: one along an open strand with a light on its point, and one round a sandy bay.
import { noise, smooth } from '../../../src/scene/town/kit/sums'
import { arc, bent, curve, cut, ellipse, isle, join, ragged, strip } from './land'
import { plot, row } from './rows'
import { boat, street, type Sketch } from './sketch'

export function strand(): Sketch {
  const seed = 61
  const n = noise(seed)
  const point = join(ellipse(50, 24, 9, 9), strip([[40, 2], [47, 12], [50, 24]], 5), 4)
  const field = ragged(join(isle(-4, -7, 55, 36, 2.5), point, 5), seed, 2)
  const crag = (x: number, z: number) => smooth(15, 5, Math.hypot(x - 50, z - 24))
  const ground = (x: number, z: number) => {
    const beach = smooth(13, 17, z) * (1 - crag(x, z)) * smooth(44, 38, x)
    const dry = 0.6 + 1.5 * smooth(0, 5, field(x, z)) + 3.4 * smooth(-2.4, -7.4, z) + 3.6 * smooth(-19, -25, z) + 0.3 * n(x * 0.09, z * 0.09) + 2.6 * crag(x, z)
    return dry * (1 - beach) + beach * (0.15 + 1.9 * smooth(0, 11, field(x, z)))
  }
  const [front, middle, top] = [bent(11.4, 42, 0.0012, -6), bent(-6.8, 46, 0.0014, -2), bent(-24.2, 38, 0.0018, -4)]
  const a = row(front, { off: 2.6, start: 2, widths: [15, 15, 15, 15, 9.6], gap: 2.4, deep: [11, 11, 11, 11, 9] })
  return {
    character: 'fishing', name: 'strand', seed, field, stone: () => -9, ground,
    streets: [street(front, 4.2), street(middle, 3.8), street(top, 3.4), street(curve([[34, 9], [42, 10], [47, 17]]), 2.4, 'path')],
    blocks: [...a.slice(0, 4), ...row(middle, { off: 2.3, start: 3, widths: [15, 15.5, 15, 15.5, 15], gap: 2.2, deep: 11.4 }), ...row(top, { off: 2.1, start: 9, widths: [15, 15, 15], gap: 2.4, deep: 10.4 })],
    home: { ...a[4], deep: 8.6 }, old: [plot(-52, 5.6, 40, 7, 6.5), plot(-45, -23, 25, 8, 7), plot(29.4, -26.6, -10, 8, 7)],
    landmark: plot(50, 28, 0, 7.4, 7.4),
    works: {
      'net-lofts': { plot: plot(-42, 21.4, 12, 13, 4) }, slipway: { line: [[15, 15.6], [15, 30]], wide: 4.4, over: true }, 'boat-hall': { plot: plot(27, 21.4, -4, 11, 6.4) },
      'sea-wall': { line: bent(14.6, 35, 0.0012, -4).filter(([x]) => x < 10), wide: 1 }, 'lifeboat-pier': { line: [[-16, 22], [-16, 45]], wide: 4.2, high: 2.2, over: true },
    },
    boats: [boat('fishing', 4, 35, 20), boat('row', -28, 34, 70), boat('sail', 25, 34.6, -30), boat('fishing', -9.6, 38, 5, 'town'), boat('row', 35, 26, 120), boat('fishing', -22, 39, 175, 'city')], flag: [6.4, 15.2],
  }
}

export function sandyBay(): Sketch {
  const seed = 67
  const n = noise(seed)
  const bay = ellipse(4, 43, 27, 23)
  const point = ellipse(-44, 32, 11, 11)
  const field = ragged(cut(join(isle(0, -2, 59, 41, 2.4), point, 6), bay, 5), seed, 1.8)
  const out = (x: number, z: number) => -bay(x, z)
  const crag = (x: number, z: number) => smooth(17, 6, Math.hypot(x + 43, z - 34))
  const ground = (x: number, z: number) => {
    const beach = smooth(9, 5.4, out(x, z))
    const dry = 0.6 + 1.5 * smooth(0, 5, field(x, z)) + 3.6 * smooth(23, 28.6, out(x, z)) + 3 * smooth(40, 47, out(x, z)) + 0.3 * n(x * 0.09, z * 0.09) + 3 * crag(x, z)
    return dry * (1 - beach) + beach * (0.15 + 1.9 * smooth(0, 6, field(x, z)))
  }
  const strandLine = arc(4, 43, 38, 34, 250, 110)
  const upper = arc(4, 43, 55.4, 51, 233, 129)
  const back = bent(-26.6, 26, 0.001, 2)
  const b = row(upper, { off: 2.2, start: 1.6, widths: [14.5, 15, 15, 15, 14.5], gap: 2.2, deep: 10.8 })
  return {
    character: 'fishing', name: 'sandy bay', seed, field, stone: () => -9, ground,
    streets: [street(strandLine, 4), street(upper, 3.8), street(back, 3.4), street(curve([[-34.6, 30.6], [-38, 31], [-42, 31.4]]), 2.4, 'path')],
    blocks: [...row(strandLine, { off: 2.4, start: 2, widths: [14.5, 15, 15, 15, 14.5], gap: 2.6, deep: [10.4, 11, 11, 11, 10.4] }), ...b, ...row(back, { off: 2, start: 10, widths: [15, 15], gap: 2.4, deep: 10.4 })],
    home: plot(43.4, 34.6, -30, 9.6, 8.6), old: [plot(-50, 19, 50, 7.6, 7), plot(51, 22, -46, 8, 7), plot(36, -21, -20, 8, 7)],
    landmark: plot(-43, 38, 10, 7.4, 7.4),
    works: {
      'net-lofts': { plot: plot(-30.6, 21, 60, 9.4, 3.8) }, slipway: { line: [[26, 23.6], [18, 33]], wide: 4.2, over: true }, 'boat-hall': { plot: plot(33.6, 33, -46, 10, 6) },
      'sea-wall': { line: arc(4, 43, 35.4, 31.4, 236, 150, 30), wide: 1 }, 'lifeboat-pier': { line: [[4, 15.6], [4, 42]], wide: 4.2, high: 2.2, over: true },
    },
    boats: [boat('fishing', 11, 34, 10), boat('row', -9, 32, 50), boat('sail', -11, 41, 20), boat('fishing', -2.6, 36, 180, 'town'), boat('row', 18, 40, 100), boat('fishing', 23, 45, 30, 'city')], flag: [-7, 14.6],
  }
}

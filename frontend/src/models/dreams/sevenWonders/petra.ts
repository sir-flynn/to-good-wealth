import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { crag } from '../../kit/ground/ground'
import { silhouette } from '../../kit/people/silhouette'
import { place } from '../../kit/placing/place'
import { slab } from '../../kit/shapes/slab'
import { turned } from '../../kit/turned/crisp'
import { roseCarved, roseCliff, roseShade } from './finishes'

const HALF = 0.42
const FLOOR = 0.66

/** A smooth shaft with a moulded foot and a flared Corinthian head. */
function column(s: Sculptor, x: number, z: number, y: Span, r: number, sides: number): void {
  const [low, high] = y
  const matrix = place(x, 0, z)
  if (sides < 8) return turned(s, [[r, low], [r * 0.86, high - r * 2.6], [r * 1.5, high]], sides, roseCarved, { matrix })
  turned(s, [
    [r * 1.35, low], [r * 1.35, low + r * 0.5], [r, low + r * 0.8], [r * 0.86, high - r * 2.6], [r * 1.05, high - r * 2.3], [r * 1.5, high - r * 0.5], [r * 1.5, high],
  ], sides, roseCarved, { matrix })
}

/** The Treasury: 25 m wide and 39 m high, two storeys cut back into a rose sandstone cliff. The wall stands at z = 0. */
export function petra(s: Sculptor, high: boolean): void {
  const put = (x: Span, y: Span, z: Span, material: Finish = roseCarved) => box(s, x, y, z, material)
  const both = (x: Span, y: Span, z: Span, material?: Finish) => {
    put(x, y, z, material)
    put([-x[1], -x[0]], y, z, material)
  }
  const sides = high ? 10 : 6

  // the cliff, and the hall behind the wall
  const cells = (a: number, b: number, c: number) => (high ? [a, b, c] : [Math.ceil(a / 3), Math.ceil(b / 3), Math.ceil(c / 3)]) as [number, number, number]
  crag(s, [-0.64, -0.42], [0, 1.68], [-0.5, 0.2], cells(3, 12, 5), 0.05, roseCliff)
  crag(s, [-0.8, -0.52], [0, 1.16], [-0.47, 0.32], cells(5, 9, 6), 0.055, roseCliff)
  crag(s, [0.42, 0.68], [0, 1.52], [-0.5, 0.24], cells(3, 12, 5), 0.05, roseCliff)
  crag(s, [0.55, 0.88], [0, 0.94], [-0.45, 0.34], cells(5, 7, 6), 0.055, roseCliff)
  crag(s, [-0.6, 0.62], [1.34, 1.86], [-0.52, 0.12], cells(11, 4, 5), 0.06, roseCliff)
  crag(s, [-0.56, 0.56], [0, 1.45], [-0.54, -0.13], cells(6, 8, 1), 0.03, roseCliff)

  // lower storey: six columns, the middle four carrying a pediment
  put([-HALF, HALF], [0, 0.018], [-0.02, 0.2])
  put([-HALF, HALF], [0.018, 0.036], [-0.02, 0.165])
  put([-HALF, HALF], [0.036, 0.47], [-0.12, 0])
  for (const x of [0.082, 0.212, 0.372]) for (const side of [-1, 1]) column(s, x * side, 0.095, [0.036, 0.468], 0.028, sides)
  both([0.24, HALF], [0.036, 0.47], [-0.02, 0.055])
  both([0.262, 0.325], [0.1, 0.13], [0.05, 0.085])
  for (const side of [-1, 1]) {
    // the worn riders between the outer columns
    turned(s, [[0.02, 0.13], [0.034, 0.18], [0.03, 0.24], [0.012, 0.28], [0, 0.3]], 6, roseCarved, { matrix: place(0.293 * side, 0, 0.062), smooth: true })
  }
  put([-0.062, 0.062], [0.036, 0.3], [-0.01, 0.012])
  put([-0.044, 0.044], [0.036, 0.275], [0.008, 0.016], P.warmWall)
  both([0.11, 0.17], [0.036, 0.2], [-0.01, 0.006], roseShade)
  put([-HALF, HALF], [0.468, 0.52], [-0.12, 0.128])
  put([-HALF - 0.012, HALF + 0.012], [0.52, 0.54], [-0.12, 0.146])
  if (high) for (let i = 0; i < 27; i++) box(s, [-0.411 + i * 0.031, -0.395 + i * 0.031], [0.506, 0.52], [0.12, 0.138], roseCarved)
  slab(s, [[-0.27, 0.54], [0.27, 0.54], [0, 0.63]], [0, 0.122], roseShade)
  for (const side of [-1, 1]) slab(s, [[0.29 * side, 0.54], [0.24 * side, 0.54], [0, 0.619], [0, 0.642]], [0, 0.148], roseCarved)
  put([-HALF, HALF], [0.54, FLOOR - 0.02], [-0.12, 0.06])
  put([-HALF - 0.01, HALF + 0.01], [FLOOR - 0.02, FLOOR], [-0.12, 0.085])

  // upper storey: a pediment broken open around a round temple
  both([0.24, 0.405], [FLOOR, 0.98], [-0.13, 0.02])
  both([0.285, 0.36], [FLOOR + 0.03, 0.9], [0.01, 0.026], roseShade)
  for (const side of [-1, 1]) {
    for (const x of [0.243, 0.4]) column(s, x * side, 0.03, [FLOOR, 0.98], 0.019, sides)
    silhouette(s, new Vector3(0.322 * side, FLOOR + 0.03, 0.035), 0.19, roseCarved)
    slab(s, [[0.42 * side, 1.052], [0.222 * side, 1.052], [0.222 * side, 1.142], [0.42 * side, 1.066]], [-0.13, 0.064], roseCarved)
  }
  both([0.222, 0.42], [0.98, 1.034], [-0.13, 0.055])
  both([0.214, 0.43], [1.034, 1.052], [-0.13, 0.07])
  both([0.3, 0.35], [1.09, 1.36], [-0.13, -0.05])

  const centre = place(0, 0, -0.02)
  turned(s, [[0.085, FLOOR], [0.085, 0.98]], sides * 2, roseCarved, { matrix: centre })
  for (let i = -2; i <= 2; i++) column(s, Math.sin(i * 0.72) * 0.11, Math.cos(i * 0.72) * 0.11 - 0.02, [FLOOR, 0.98], 0.018, sides)
  silhouette(s, new Vector3(0, FLOOR + 0.01, 0.082), 0.22, roseCarved)
  turned(s, [
    [0.128, 0.98], [0.128, 1.03], [0.142, 1.034], [0.142, 1.05], [0.125, 1.056], [0.08, 1.088], [0.045, 1.13], [0.028, 1.17], [0.04, 1.185], [0.04, 1.196], [0.016, 1.2],
    [0.018, 1.215], [0.046, 1.25], [0.05, 1.27], [0.034, 1.292], [0.018, 1.3], [0.022, 1.315], [0, 1.335],
  ], sides * 2, roseCarved, { matrix: centre })

  // candles on the sand, as on the evenings when Petra is open by night
  const rows = high ? 4 : 1
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < 9; i++) {
      const [x, z] = [(i - 4) * 0.085 + (row % 2) * 0.04, 0.27 + row * 0.06 + ((i * 7) % 3) * 0.01]
      box(s, [x - 0.005, x + 0.005], [0, 0.016], [z - 0.005, z + 0.005], P.bulb)
    }
  }
}

// A player's own playing piece in pale stone, on a plinth by the quay: it says whose town this is to somebody who cannot tell the colours apart.
import type { Bag, Point } from '../kit/bag'
import { K, PALE, ink } from '../kit/inks'

/** The corners of a playing piece as it stands on the board, three numbers each, and the three corners of each of its faces. */
export interface Shape { corners: Float32Array<ArrayBuffer>; faces: Uint32Array<ArrayBuffer> }

/** Metres to a board unit: a car is as long as a small house, or nobody could tell it from the table. */
const LARGE = 9
/** How coarsely it is cut, beside the smallest thing worth drawing, and the finest there is any use for. */
const [COARSE, FINEST] = [0.55, 0.12]
const HIGH = 1.5
const PLINTH = ink(K.stone, '#c9bac2')

/** Draws it at the origin, seen from its side. Corners that lie closer together than the chisel is wide become one. */
export function carve(bag: Bag, { corners, faces }: Shape) {
  bag.box([-2.7, 2.7], [-0.6, 0.35], [-1.5, 1.5], PLINTH)
  bag.box([-2.3, 2.3], [0.35, HIGH], [-1.1, 1.1], PLINTH)
  bag.shade(-2.3, 2.3, -1.1, 1.1, HIGH + 1.4)
  const cell = Math.max(FINEST, bag.least * COARSE) / LARGE
  const cells = new Map<string, { sum: [number, number, number]; count: number; at: number }>()
  const cellOf = Array.from({ length: corners.length / 3 }, (_, i) => {
    const [x, y, z] = [corners[i * 3], corners[i * 3 + 1], corners[i * 3 + 2]]
    const name = `${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)}`
    let mine = cells.get(name)
    if (!mine) cells.set(name, (mine = { sum: [0, 0, 0], count: 0, at: cells.size }))
    mine.sum[0] += x
    mine.sum[1] += y
    mine.sum[2] += z
    mine.count++
    return mine.at
  })
  const points = [...cells.values()].map(({ sum: [x, y, z], count }): Point => [x / count, y / count, z / count])
  const cut = new Set<string>()
  bag.at(0, HIGH, 0, Math.PI / 2, () => {
    for (let i = 0; i < faces.length; i += 3) {
      const [a, b, c] = [cellOf[faces[i]], cellOf[faces[i + 1]], cellOf[faces[i + 2]]]
      const name = [a, b, c].sort((m, n) => m - n).join()
      if (a === b || b === c || a === c || cut.has(name)) continue
      cut.add(name)
      bag.triangle(points[a], points[b], points[c], PALE)
    }
  }, LARGE)
}

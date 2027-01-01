import type { Spot } from '../kit/building/Faces'
import type { Ground, Survey } from '../kit/land/survey'
import type { Square } from '../kit/land/plan'

// What the page itself needs of a place drawn from its pack. Everything that builds one stays with the worker.

/** The painting nearest the place, and the wider one. The camera ends in the first and looks out over the second. */
export const NEAR: Square = { x: -160, z: -160, span: 320 }
export const FAR: Square = { x: -1050, z: -1050, span: 2100 }

/** A camera is carried over whatever stands within this far, on a grid this fine. */
export const [REACH, CELL] = [330, 5]
/** Points along a side of the grid of roofs. */
export const across = 2 * REACH / CELL + 1

type Three = readonly [x: number, y: number, z: number]
/** What the page needs to know of it, small and plain enough to be sent from the worker. */
export interface Stood { eye: Three; at: Three; fov: number; way: Spot; turn: number; front: number; tall: number; width: number; survey: Survey; roofs: Float32Array; /** The square that is painted finely, where it is not the usual one. */ near?: Square }

/** The height of the ground or of the roof over it, smooth enough to carry a camera across a town. */
export function skylineOf(ground: Ground, roofs: Float32Array): Ground {
  const at = (i: number, j: number) => Math.max(roofs[j * across + i], ground(i * CELL - REACH, j * CELL - REACH))
  return (x, z) => {
    const [a, b] = [(x + REACH) / CELL, (z + REACH) / CELL]
    if (!(a >= 0 && b >= 0 && a < across - 1 && b < across - 1)) return ground(x, z)
    const [i, j] = [Math.floor(a), Math.floor(b)]
    const [p, q] = [a - i, b - j]
    return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q
  }
}

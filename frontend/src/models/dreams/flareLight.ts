import type { ModelGeometry } from '../sculpt/model'
import type { Shelter } from '../sculpt/shelter'
import { halfBeam, HULL, LENGTH } from './yachtHull'

const seen = new WeakSet<Shelter>()

/**
 * A model beyond the reach of the shadow map finds its shade from a picture of its heights, in which whatever overhangs is solid down to the water.
 * The flare of Aqualot's bow would so darken her own side in hard steps. Nothing outside her waterline throws any shade, then, once for each model.
 */
export function letFlareBe({ solid }: ModelGeometry): void {
  const { shelter } = solid.userData as { shelter?: Shelter }
  if (!shelter || seen.has(shelter)) return
  seen.add(shelter)
  const { crowns, columns, rows, span: [x0, z0, width, depth] } = shelter
  const k = LENGTH / HULL
  for (let column = 0; column < columns; column++) {
    const x = (x0 + (column + 0.5) / columns * width) * k + LENGTH / 2
    const side = x < 24 ? Infinity : halfBeam(Math.min(LENGTH, x * 1.03)) - 0.7 // her terraces lie open, and her tender beside them
    for (let row = 0; row < rows; row++) if (Math.abs(z0 + (row + 0.5) / rows * depth) * k > side) crowns[row * columns + column] = 0
  }
}

import { DataUtils } from 'three'
import type { Shelter } from '../sculpt/shelter'
import { seeded } from '../sculpt/random'

const MOST = 140
const TRIES = 1200

/** Places on a model where rain would land on something flat, as (x, y, z, seed). */
export function landingSpots(shelter: Shelter | undefined): Float32Array {
  if (!shelter) return new Float32Array()
  const { values, columns, rows, span: [x0, z0, width, depth] } = shelter
  const random = seeded(columns * 131 + rows)
  const spots: number[] = []
  for (let i = 0; i < TRIES && spots.length < MOST * 4; i++) {
    const [column, row] = [Math.floor(random() * columns), Math.floor(random() * rows)]
    const cell = (row * columns + column) * 2
    const top = DataUtils.fromHalfFloat(values[cell])
    if (top < 0.02 || DataUtils.fromHalfFloat(values[cell + 1]) < 0.95) continue
    spots.push(x0 + ((column + 0.5) / columns) * width, top, z0 + ((row + 0.5) / rows) * depth, random())
  }
  return Float32Array.from(spots)
}

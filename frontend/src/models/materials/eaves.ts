import { DataUtils } from 'three'
import type { Eaves } from '../../environment/rainwater/Drips'
import { seeded } from '../sculpt/random'
import type { Shelter } from '../sculpt/shelter'

const MOST = 150
/** The least drop worth watching, in the model's own units. */
const LEAST_FALL = 0.09
/** Cells between an edge and where its water falls. */
const CLEAR = 2
const SIDES = [[CLEAR, 0], [-CLEAR, 0], [0, CLEAR], [0, -CLEAR]] as const

/** Places along the edges of roofs, decks and walls, though not of a cut block of sea, where water would run off, and how far below each the next surface is. */
export function eavesOf(shelter: Shelter | undefined): Eaves {
  if (!shelter) return { spots: new Float32Array(), falls: new Float32Array() }
  const { values, pools, columns, rows, span: [x0, z0, width, depth] } = shelter
  const topAt = (column: number, row: number) =>
    column < 0 || row < 0 || column >= columns || row >= rows ? 0 : Math.max(0, DataUtils.fromHalfFloat(values[(row * columns + column) * 2]))
  const random = seeded(columns * 77 + rows)
  const edges: number[][] = []
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const top = topAt(column, row)
      if (top < LEAST_FALL || pools[row * columns + column]) continue
      for (const [dx, dz] of SIDES) {
        const fall = top - topAt(column + dx, row + dz)
        // a pole is all edge, and no water gathers on it
        if (fall < LEAST_FALL || top - topAt(column - dx, row - dz) > LEAST_FALL) continue
        edges.push([x0 + ((column + 0.5 + dx / 2) / columns) * width, top, z0 + ((row + 0.5 + dz / 2) / rows) * depth, random(), fall])
      }
    }
  }
  const chosen = edges.map(edge => ({ edge, order: random() })).sort((a, b) => a.order - b.order).slice(0, MOST).map(({ edge }) => edge)
  return { spots: Float32Array.from(chosen.flatMap(edge => edge.slice(0, 4))), falls: Float32Array.from(chosen, edge => edge[4]) }
}

// Draws a town again after a change, and only the pieces of it that have changed. The rest are kept as they were handed over.
import type { Town } from '../describe'
import type { Plan } from '../plans/plan'
import { RANKS } from '../weights'
import { drawHeights, drawPaints, type Traces } from './fromAbove'
import type { Shape } from './statue'
import { piecesOf, type Detail, type DrawnTown } from './town'
import { join, weld, type Welded } from './weld'

interface Kept extends Traces { key: string; mesh: Welded }
/** Every piece of a town as it was last drawn. */
export type Pieces = readonly Kept[]

export interface Redrawn {
  drawn: DrawnTown
  /** For the next time. */
  pieces: Pieces
  /** Which pieces had to be drawn, by their number in `piecesOf`. */
  fresh: number[]
}

export function redraw(before: Pieces | undefined, town: Town, plan: Plan, colour: string, detail: Detail, statue?: Shape): Redrawn {
  const fresh: number[] = []
  const pieces = piecesOf(town, plan, colour, detail, statue).map(({ key, draw }, i): Kept => {
    if (before?.[i]?.key === key) return before[i]
    fresh.push(i)
    const bag = draw()
    const { shades, glows, paints } = bag
    return { key, mesh: weld([bag]), shades, glows, paints }
  })
  const reached = RANKS.indexOf(town.rank)
  const mesh = join(pieces.map((piece) => piece.mesh))
  return {
    drawn: {
      mesh, heights: drawHeights(detail.heights, plan, pieces), paints: drawPaints(detail.paints, plan, pieces, (from) => RANKS.indexOf(from) <= reached),
      triangles: mesh.index.length / 3,
    },
    pieces, fresh,
  }
}

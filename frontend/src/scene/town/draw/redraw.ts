// Draws a town again after a change, and only the pieces of it that have changed, with the parts of its two pictures that they reach. The rest is
// kept as it was handed over.
import type { Town } from '../describe'
import type { Plan } from '../plans/plan'
import { RANKS } from '../weights'
import { drawHeights, drawPaints, partOf, type Sheet, type Traces } from './fromAbove'
import type { Shape } from './statue'
import { piecesOf, type Detail, type DrawnTown } from './town'
import { join, weld, type Welded } from './weld'

interface Kept extends Traces { key: string; mesh: Welded }
/** Every piece of a town as it was last drawn, and its two pictures. */
export interface Pieces { kept: readonly Kept[]; heights: Sheet; paints: Sheet; /** What of the pictures comes from the plan and the rank. */ ground: string }

export interface Redrawn {
  drawn: DrawnTown
  /** For the next time. */
  pieces: Pieces
  /** Which pieces had to be drawn, by their number in `piecesOf`. */
  fresh: number[]
}

/** The page is given these for good, and what is drawn next begins with them. */
const copyOf = ({ size, data }: Sheet): Sheet => ({ size, data: data.slice() })

export function redraw(before: Pieces | undefined, town: Town, plan: Plan, colour: string, detail: Detail, statue?: Shape): Redrawn {
  const fresh: number[] = []
  const kept = piecesOf(town, plan, colour, detail, statue).map(({ key, draw }, i): Kept => {
    const last = before?.kept[i]
    if (last?.key === key) return last
    fresh.push(i)
    const bag = draw()
    const { shades, glows, paints } = bag
    return { key, mesh: weld([bag]), shades, glows, paints }
  })
  const reached = RANKS.indexOf(town.rank)
  const ground = JSON.stringify([plan.name, town.rank, detail.heights, detail.paints])
  const last = before?.ground === ground ? before : undefined
  /** What stood there leaves its part of a picture as well as what stands there now. */
  const changed = last ? fresh.flatMap((i) => [last.kept[i], kept[i]]) : []
  const again = (of: 'heights' | 'paints') => last && { sheet: last[of], part: partOf(detail[of], changed, of) }
  const heights = drawHeights(detail.heights, plan, kept, again('heights'))
  const paints = drawPaints(detail.paints, plan, kept, (from) => RANKS.indexOf(from) <= reached, again('paints'))
  const mesh = join(kept.map((piece) => piece.mesh))
  return {
    drawn: { mesh, heights: copyOf(heights), paints: copyOf(paints), triangles: mesh.index.length / 3 },
    pieces: { kept, heights, paints, ground }, fresh,
  }
}

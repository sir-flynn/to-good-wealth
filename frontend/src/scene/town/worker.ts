import type { Town } from './describe'
import { redraw, type Pieces } from './draw/redraw'
import type { Shape } from './draw/statue'
import type { Detail, DrawnTown } from './draw/town'
import { piecesOn, topsOf } from './draw/weld'
import { fetchFor } from './fetched'
import type { Lot } from './plans/plan'
import { planFor } from './plans'

export interface Order {
  id: number
  /** Whose it is, and in which form. What was drawn for the same one before is drawn again only where it differs. */
  of: string
  town: Town
  colour: string
  statue: Shape
  detail: Detail
}
/** Nothing more is wanted of these. */
export interface Farewell { forget: string }
export interface Drawn { id: number; drawn: DrawnTown; blocks: Lot[]; /** Metres from the water to the top of the highest thing on each. */ tops: number[]; /** How many pieces had to be drawn. */ fresh: number }
/** The ground plan or a rare building could not be fetched, or something is wrong with it. */
export interface Failed { id: number; problem: string }

const kept = new Map<string, Pieces>()

/** Drawing a town takes far longer than a picture may, so it happens here, away from the page. */
self.addEventListener('message', async ({ data }: MessageEvent<Order | Farewell>) => {
  if ('forget' in data) return void kept.delete(data.forget)
  const { id, of, town, colour, statue, detail } = data
  try {
    const [plan] = await Promise.all([planFor(town, undefined), fetchFor(town)]) // the server keeps no number of plans, and until DEALT is raised it need not
    const { drawn, pieces, fresh } = redraw(kept.get(of), town, plan, colour, detail, statue)
    kept.set(of, pieces)
    const { mesh: { position, normal, ink, uv, info, index }, heights, paints } = drawn
    const tops = topsOf(drawn.mesh, plan.blocks.map((_, block) => piecesOn(block)), plan.blocks.map(({ high }) => high))
    self.postMessage({ id, drawn, blocks: plan.blocks, tops, fresh: fresh.length } satisfies Drawn, { transfer: [position, normal, ink, uv, info, index, heights.data, paints.data].map(({ buffer }) => buffer) })
  } catch (error) {
    self.postMessage({ id, problem: String(error) } satisfies Failed)
  }
})

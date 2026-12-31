// Puts a whole town together from its description and its ground plan. It touches no page, so it can be done away from the main thread.
import { chance } from '../chance'
import type { Town } from '../describe'
import { Bag } from '../kit/bag'
import { dice } from '../kit/dice'
import { grass, layLand } from '../kit/ground'
import { landmark, type Site } from '../landmarks'
import type { Plan } from '../plans/plan'
import { ON_A_PLOT, works } from '../fetched'
import { RANKS, type Rank } from '../weights'
import { garden } from '../recipes/yard'
import { drawBlock } from './block'
import { drawNeighbours } from './neighbours'
import { drawFolk, drawHome, drawOffice, drawStreets, onLot, townStyle } from './civic'
import { drawHeights, drawPaints, type Sheet } from './fromAbove'
import type { Shape } from './statue'
import { weld, type Welded } from './weld'

/** How finely a town is drawn. Every level of quality is one of these and nothing else. */
export interface Detail {
  /** Metres: the smallest thing worth drawing. */
  least: number
  /** Metres between points of the ground. */
  step: number
  /** Dots across the two pictures of the town from above. */
  heights: number
  paints: number
  /** How far the light is followed for shade, in steps. None leaves the soft shade alone. */
  steps: number
}
export interface DrawnTown { mesh: Welded; heights: Sheet; paints: Sheet; triangles: number }

/** One of the bags a town is made of, still to be filled. While the key stays the same, so does everything that would be in it. */
export interface Piece { key: string; draw(): Bag }

/**
 * The pieces of a town: its land, what everybody shares, its twelve blocks in order, and then the neighbours on each of those twelve.
 * Buying something changes its own block's two pieces. When that gives the town a new rank, the shared piece and the neighbours change too, but
 * no other block. On a block with two things each has a place of its own, and only a good deal makes room for the other: see shares.ts.
 */
export function piecesOf(town: Town, plan: Plan, colour: string, { least, step }: Pick<Detail, 'least' | 'step'>, statue?: Shape): Piece[] {
  const { blocks, ...rest } = town
  const { character, look, rank } = town
  const style = townStyle(town)
  const reached = RANKS.indexOf(rank)
  const here = (from: Rank) => RANKS.indexOf(from) <= reached
  const piece = (of: unknown[], fill: (bag: Bag) => void): Piece => ({
    key: JSON.stringify([plan.name, character, look, least, step, ...of]),
    draw() { const bag = new Bag(least); fill(bag); return bag },
  })
  const each = (what: string, of: unknown[], draw: typeof drawNeighbours) =>
    blocks.map((block) => piece([what, block, colour, ...of], (bag) => draw(bag, block, { lot: plan.blocks[block.at], style, colour, rank })))

  const land = piece(['land'], (bag) => layLand(bag, plan, { step, colour: grass(look, ...style.greens, style.sand), stone: style.stone, rocks: least > 0.6 ? 0.22 : 0.4 }, dice(chance(look, 'land'))))
  const shared = piece(['shared', rest, colour], (bag) => {
    const draw = (what: string) => dice(chance(look, what))
    const site = ({ wide, deep, foot }: { wide: number; deep: number; foot: number }, what: string): Site => ({ r: draw(what), style, colour, wide, deep, foot })
    onLot(bag, plan.landmark, style, () => landmark(town.landmark)(bag, site(plan.landmark, 'landmark')))
    for (const [name, work] of Object.entries(plan.works)) {
      const built = town.works.includes(name)
      if (ON_A_PLOT.has(name)) {
        const lot = { ...work, at: work.line[0], bow: 0 }
        onLot(bag, lot, style, () => built ? works().ON_PLOT[name](bag, site(work, name)) : garden(bag, { x0: -work.wide / 2 + 0.3, x1: work.wide / 2 - 0.3, z0: -work.deep + 0.3, z1: -0.3, r: draw(name), style }, { open: true }))
      } else if (built) works().ON_LINE[name]?.(bag, { ...site(work, name), plan, work })
    }
    drawHome(bag, plan.home, town.home, style, colour)
    drawOffice(bag, plan.office, town.travelOffice.length, style, colour, chance(look, 'office'))
    plan.old.slice(0, town.oldHouses).forEach((lot, i) => drawFolk(bag, lot, { style, colour, floors: 2, look: chance(look, 'old', i), old: true }))
    plan.folk.forEach(({ lot, from }, i) => {
      if (here(from)) drawFolk(bag, lot, { style, colour, floors: (style.low ? 1 : 2) + Math.min(2, reached - 1), look: chance(look, 'folk', i) })
    })
    drawStreets(bag, plan, town, colour, style, statue)
  })
  return [land, shared, ...each('owned', [], drawBlock), ...each('neighbours', [rank], drawNeighbours)]
}
export const bagsOf = (...of: Parameters<typeof piecesOf>) => piecesOf(...of).map((piece) => piece.draw())

export function drawTown(town: Town, plan: Plan, colour: string, detail: Detail): DrawnTown {
  const bags = bagsOf(town, plan, colour, detail)
  const reached = RANKS.indexOf(town.rank)
  return {
    mesh: weld(bags), heights: drawHeights(detail.heights, plan, bags), paints: drawPaints(detail.paints, plan, bags, (from) => RANKS.indexOf(from) <= reached),
    triangles: bags.reduce((sum, bag) => sum + bag.triangles, 0),
  }
}

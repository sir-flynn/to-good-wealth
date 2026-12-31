// Puts a whole town together from its description and its ground plan. It touches no page, so it can be done away from the main thread.
import { chance } from '../chance'
import type { Town } from '../describe'
import { Bag } from '../kit/bag'
import { dice } from '../kit/dice'
import { grass, layLand } from '../kit/ground'
import { landmark, type Site } from '../landmarks'
import type { Plan } from '../plans/plan'
import { ON_LINE, ON_PLOT } from '../works'
import { RANKS, type Rank } from '../weights'
import { garden } from '../recipes/yard'
import { drawBlock } from './block'
import { drawNeighbours } from './neighbours'
import { drawFolk, drawHome, drawOffice, drawStreets, onLot, townStyle } from './civic'
import { drawHeights, drawPaints, type Sheet } from './fromAbove'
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

/**
 * The bags a town is made of: its land, what everybody shares, its twelve blocks in order, and then the neighbours on each of those twelve.
 * Buying something changes its own block's two bags. When that gives the town a new rank, the shared bag and the neighbours change too, but
 * no other block. On a block with two things each has a place of its own, and only a good deal makes room for the other: see shares.ts.
 */
export function bagsOf(town: Town, plan: Plan, colour: string, { least, step }: Pick<Detail, 'least' | 'step'>) {
  const style = townStyle(town)
  const reached = RANKS.indexOf(town.rank)
  const here = (from: Rank) => RANKS.indexOf(from) <= reached
  const [land, shared] = [new Bag(least), new Bag(least)]
  layLand(land, plan, { step, colour: grass(town.look, ...style.greens, style.sand), stone: style.stone, rocks: least > 0.6 ? 0.22 : 0.4 }, dice(chance(town.look, 'land')))

  const draw = (what: string) => dice(chance(town.look, what))
  const site = ({ wide, deep, foot }: { wide: number; deep: number; foot: number }, what: string): Site => ({ r: draw(what), style, colour, wide, deep, foot })
  onLot(shared, plan.landmark, style, () => landmark(town.landmark)(shared, site(plan.landmark, 'landmark')))
  for (const [name, work] of Object.entries(plan.works)) {
    const built = town.works.includes(name)
    if (Object.hasOwn(ON_PLOT, name)) {
      const lot = { ...work, at: work.line[0], bow: 0 }
      onLot(shared, lot, style, () => built ? ON_PLOT[name](shared, site(work, name)) : garden(shared, { x0: -work.wide / 2 + 0.3, x1: work.wide / 2 - 0.3, z0: -work.deep + 0.3, z1: -0.3, r: draw(name), style }, { open: true }))
    } else if (built && Object.hasOwn(ON_LINE, name)) ON_LINE[name](shared, { ...site(work, name), plan, work })
  }
  drawHome(shared, plan.home, town.home, style, colour)
  drawOffice(shared, plan.office, town.travelOffice.length, style, colour, chance(town.look, 'office'))
  plan.old.slice(0, town.oldHouses).forEach((lot, i) => drawFolk(shared, lot, { style, colour, floors: 2, look: chance(town.look, 'old', i), old: true }))
  plan.folk.forEach(({ lot, from }, i) => {
    if (here(from)) drawFolk(shared, lot, { style, colour, floors: (style.low ? 1 : 2) + Math.min(2, reached - 1), look: chance(town.look, 'folk', i) })
  })
  drawStreets(shared, plan, town, colour, style)
  const each = (draw: typeof drawNeighbours) => town.blocks.map((block) => {
    const bag = new Bag(least)
    draw(bag, block, { lot: plan.blocks[block.at], style, colour, rank: town.rank })
    return bag
  })
  return [land, shared, ...each(drawBlock), ...each(drawNeighbours)]
}

export function drawTown(town: Town, plan: Plan, colour: string, detail: Detail): DrawnTown {
  const bags = bagsOf(town, plan, colour, detail)
  const reached = RANKS.indexOf(town.rank)
  return {
    mesh: weld(bags), heights: drawHeights(detail.heights, plan, bags), paints: drawPaints(detail.paints, plan, bags, (from) => RANKS.indexOf(from) <= reached),
    triangles: bags.reduce((sum, bag) => sum + bag.triangles, 0),
  }
}

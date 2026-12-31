// A flat piece of land with one card's building on each of its plots, for looking at them side by side.
import { buildingFor } from '../../../src/scene/town/cards'
import { chance } from '../../../src/scene/town/chance'
import type { Character } from '../../../src/scene/town/describe'
import { drawHeights, drawPaints } from '../../../src/scene/town/draw/fromAbove'
import { level } from '../../../src/scene/town/draw/block'
import type { Detail, DrawnTown } from '../../../src/scene/town/draw/town'
import { weld } from '../../../src/scene/town/draw/weld'
import { Bag } from '../../../src/scene/town/kit/bag'
import { dice } from '../../../src/scene/town/kit/dice'
import { grass, layLand } from '../../../src/scene/town/kit/ground'
import type { Spot } from '../../../src/scene/town/kit/sums'
import type { Plan } from '../../../src/scene/town/plans/plan'
import { drawBuilding } from '../../../src/scene/town/recipes/all'
import { styleOf } from '../../../src/scene/town/styles'

const [ACROSS, WIDE, DEEP] = [4, 17, 24]
/** Where the middle of plot `i` is, in metres. */
export const plotAt = (i: number): Spot => [((i % ACROSS) - (ACROSS - 1) / 2) * WIDE, (Math.floor(i / ACROSS) - 1) * DEEP]

export function cardBags(names: string[], character: Character, look: number, colour: string, { least, step }: Pick<Detail, 'least' | 'step'>) {
  const shore: Spot[] = [[-38, -40], [38, -40], [38, 33], [-38, 33]]
  const plan: Plan = {
    character, name: 'cards', shores: [{ line: shore, stone: shore.map(() => true) }], ground: () => 1.9, streets: [], squares: [], lawns: [], blocks: [], folk: [], old: [], works: {}, lamps: [], trees: [], boats: [], piers: [], bridges: [],
    home: null!, office: null!, landmark: null!, flag: [0, 0], stalls: [],
  }
  for (let row = 0; row < 3; row++) plan.squares.push({ edge: [[-36, row * DEEP - DEEP + 0.4], [36, row * DEEP - DEEP + 0.4], [36, row * DEEP - DEEP + (row < 2 ? 5.4 : 9)], [-36, row * DEEP - DEEP + (row < 2 ? 5.4 : 9)]], from: 'hamlet' })
  const style = styleOf(character, look)
  const land = new Bag(least)
  layLand(land, plan, { step, colour: grass(look, ...style.greens, style.sand), stone: style.stone, rocks: 0 }, dice(look))
  const bags = names.map((name, i) => {
    const bag = new Bag(least)
    const [x, z] = plotAt(i)
    const building = buildingFor({ name, class: '', kind: 'property' })
    bag.at(x, 1.92, z, 0, () => {
      const [wide, deep] = [building.deal === 'small' ? 11.4 : 14.4, 11.6]
      level(bag, { wide, deep, foot: 0, bow: 0 }, style)
      drawBuilding(bag, { r: dice(chance(look, name)), style, colour, wide, deep, foot: 0.4, taller: 0, party: [false, false], building: { stage: 0, level: 0, runDown: false, works: null, garden: [] } }, { ...building, name })
    })
    return bag
  })
  return { plan, bags: [land, ...bags] }
}

export function drawCards(names: string[], character: Character, look: number, colour: string, detail: Detail): DrawnTown {
  const { plan, bags } = cardBags(names, character, look, colour, detail)
  return { mesh: weld(bags), heights: drawHeights(detail.heights, plan, bags), paints: drawPaints(detail.paints, plan, bags, () => true), triangles: bags.reduce((sum, bag) => sum + bag.triangles, 0) }
}

// The houses on a block that belong to nobody at the table. They come because of what is owned there, and more come as the whole town grows.
import { chance } from '../chance'
import type { Block } from '../describe'
import type { Bag } from '../kit/bag'
import { dice, type Dice } from '../kit/dice'
import { house } from '../kit/house'
import { COATS, OPENING, plain } from '../kit/inks'
import { fence, lampPost, person, table, washing } from '../kit/things'
import { hedge, tree } from '../kit/trees'
import type { Lot } from '../plans/plan'
import { MOST_FLOORS } from '../recipes/stand'
import { GROUNDS, court, garden } from '../recipes/yard'
import type { Style } from '../styles'
import type { Rank } from '../weights'
import type { Place } from './block'
import { onFront, sharesOf, type Stretch } from './shares'

/** How much fuller blocks are, and how many storeys their neighbours gain, as the whole town grows. */
const RISE: Record<Rank, number> = { hamlet: 0, town: 0, city: 1, metropolis: 2 }
/** How deep the houses along the front are, and those down the far side. */
const [FRONT, WING] = [6, 3.4]
/** Metres of front: less than this has no house on it. */
const LEAST_HOUSE = 2.6
/** Room in the back row for a gate and a tree. */
const GATE = 1.7

interface Row extends Stretch { style: Style; colour: string; look: number; deep: number; foot: number; floors: number; party: readonly [boolean, boolean]; shops: number; bend?: Pick<Lot, 'wide' | 'bow'>; only?: number }

/** Narrow ones rather than too few: a street of them is what makes a town look lived in. */
const housesIn = ({ x0, x1 }: Stretch, { front }: Style) => Math.max(1, Math.round((x1 - x0) / front + 0.2))

/**
 * Houses from x0 to x1 along a front, with plain boards over their shops and no colour of anybody's. Each has dice of its own, so one that
 * is there already keeps its place, its width and its walls when the next arrives. It may gain storeys, and no more than that.
 */
function row(bag: Bag, { x0, x1, style, colour, look, deep, foot, floors, party, shops, bend = { wide: 99, bow: 0 }, only }: Row) {
  if (x1 - x0 < LEAST_HOUSE) return
  const n = housesIn({ x0, x1 }, style)
  const wide = (x1 - x0) / n
  let last = ''
  for (let i = 0; i < n; i++) {
    const r = dice(chance(look, 'house', i))
    const own = style.house(r)
    let more = r.chance(0.4) ? 1 : r.chance(0.2) ? -1 : 0
    // never two alike side by side
    if (`${own.wall.rgb},${more}` === last) more = more > 0 ? 0 : 1
    last = `${own.wall.rgb},${more}`
    let door = own.door
    for (let k = 0; k < 8 && door.toLowerCase() === colour.toLowerCase(); k++) door = style.door(r)
    const shop = r.chance(shops) ? { inside: r.pick([OPENING.shop, OPENING.cafe, OPENING.shop, OPENING.workshop]), colour: r.pick(['#b9a08a', '#8a9a9a', '#a08a98']), awning: r.chance(0.5) } : null
    if (only !== undefined && i !== only) continue
    onFront(bag, x0 + wide * (i + 0.5), bend, () => house(bag, { ...own, door, wide: wide + 0.05, deep, floors: Math.max(Math.min(2, floors), Math.min(MOST_FLOORS, floors + more)), shop, foot, party: [i > 0 || party[0], i < n - 1 || party[1]] }, r))
  }
}

/** Draws whoever has moved in on a block, and the gardens that wait for the rest of them. */
export function drawNeighbours(bag: Bag, block: Block, { lot, style, colour, rank }: Place & { rank: Rank }) {
  const { kept, side, deep, back } = sharesOf(block, lot)
  const { wide, foot, bow } = lot
  const rise = RISE[rank]
  const empty = !block.buildings.length
  const full = empty ? (rise ? 3 : 0) : Math.min(6, block.weight + rise)
  const good = block.buildings.some(({ deal }) => deal === 'good')
  const most = style.low ? 3 : 5
  const usual = (style.low ? 1 : 2) + rise
  const own = (what: string): Dice => dice(chance(block.look, what))
  bag.at(lot.at[0], lot.high, lot.at[1], lot.turn, () => {
    if (kept) {
      const floors = Math.min(most, usual + (full >= 4 ? 1 : 0) + (full >= 6 ? 1 : 0))
      const next = side > 0 ? 0 : housesIn(kept, style) - 1
      const end = empty ? -deep : -deep + back
      if (kept.x1 - kept.x0 < LEAST_HOUSE) garden(bag, { x0: kept.x0 + 0.1, x1: kept.x1 - 0.1, z0: end + 0.2, z1: -bow - 0.2, r: own('garden'), style }, { open: true })
      else if (full < 2) bag.at(0, 0, -bow, 0, () => {
        const patch = { x0: kept.x0 + 0.2, x1: kept.x1 - 0.2, z0: end + 0.2, z1: -0.2, r: own('garden'), style }
        if (block.look % 4 < 2) GROUNDS.orchard(bag, patch)
        else garden(bag, patch)
      })
      else {
        row(bag, { ...kept, style, colour, look: chance(block.look, 'front'), deep: FRONT, foot, floors, party: [side > 0 && !empty, side < 0 && !empty], shops: 0.5, bend: lot, only: full < 3 ? next : undefined })
        if (full < 3) onFront(bag, side > 0 ? kept.x0 : kept.x1, lot, () => lampPost(bag, 0, 0, 0.9))
        const [yard0, yard1] = [end, -FRONT - bow]
        // a wing down the far side, looking out
        const wing = full >= 4 && yard1 - yard0 > 3
        if (wing) bag.at(side > 0 ? kept.x1 : kept.x0, 0, (yard0 + yard1) / 2, (side * Math.PI) / 2, () => row(bag, { x0: -(yard1 - yard0) / 2, x1: (yard1 - yard0) / 2, style, colour, look: chance(block.look, 'wing'), floors: Math.max(2, floors - 1), deep: WING, foot, party: [true, true], shops: 0 }))
        const patch = { x0: kept.x0 + (wing && side < 0 ? WING : 0.1), x1: kept.x1 - (wing && side > 0 ? WING : 0.1), z0: yard0, z1: yard1 - 0.2, r: own('yard'), style }
        if (patch.x1 - patch.x0 > 1.6 && yard1 - yard0 > 1.4) {
          if (full < 4) garden(bag, patch, { open: true })
          else { court(bag, patch); if (yard1 - yard0 > 2.4) washing(bag, patch.x0 + 0.3, patch.x1 - 0.3, (yard0 + yard1) / 2 - 0.6, own('washing'), undefined, 3) }
        }
      }
    }
    if (empty) return
    if (back && full >= 5) bag.at(0, 0, -deep, Math.PI, () => {
      const cut = own('gate').between(-wide * 0.16, wide * 0.16)
      const like = { style, colour, floors: Math.min(most, usual + (full >= 6 ? 1 : 0)), deep: back, foot, party: [false, false] as const, shops: 0.2 }
      row(bag, { ...like, look: chance(block.look, 'back', 0), x0: -wide / 2, x1: cut - GATE / 2 })
      row(bag, { ...like, look: chance(block.look, 'back', 1), x0: cut + GATE / 2, x1: wide / 2 })
      hedge(bag, cut - GATE / 2 + 0.1, cut - 0.45, 0, 0.4, 0.9)
      hedge(bag, cut + 0.45, cut + GATE / 2 - 0.1, 0, 0.4, 0.9)
    })
    else {
      // trees at the back, so that every block is a fifth green however full its front is
      const r = own('trees')
      const n = Math.floor(wide / 3.6)
      for (let i = 0; i < n; i++) if (!r.chance(0.25)) tree(bag, -wide / 2 + (wide * (i + 0.5)) / n, 0, -lot.deep + 0.8, r.chance(0.5) ? r.pick(style.trees) : 'bush', r.between(1.4, 1.9) * (r.chance(0.5) ? 2 : 1), r)
      if (back) bag.paint('lawn', [[-wide / 2 + 0.1, -deep + 0.4], [wide / 2 - 0.1, -deep + 0.4], [wide / 2 - 0.1, -deep + back], [-wide / 2 + 0.1, -deep + back]])
      fence(bag, [-wide / 2, -lot.deep + 0.15], [wide / 2, -lot.deep + 0.15], style.stone, 'wall', 0.8)
    }
    const r = own('people')
    if (full >= 3) for (let i = 0; i < 1 + rise; i++) person(bag, r.between(-wide / 2 + 1, wide / 2 - 1), 1 + r() * 0.8, r.pick(COATS), r() * 6)
    if (full >= 4 && !good && own('table').chance(0.6)) table(bag, own('table').between(-wide / 3, wide / 3), 1.5, plain('#c9b4a4'))
  })
}

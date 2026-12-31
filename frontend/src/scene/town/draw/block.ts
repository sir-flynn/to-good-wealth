// One block of a town: what a player owns there, and the neighbours who moved in because of it.
import type { Block } from '../describe'
import type { Bag } from '../kit/bag'
import { dice, type Dice } from '../kit/dice'
import { house } from '../kit/house'
import { COPPER, K, OPENING, PALE, bulb, ink, plain } from '../kit/inks'
import { clock } from '../kit/masonry'
import { fence, lampPost, person, table, washing } from '../kit/things'
import { hedge, tree } from '../kit/trees'
import type { Lot } from '../plans/plan'
import { drawBuilding } from '../recipes/all'
import { MOST_FLOORS, type Body, type Stand } from '../recipes/stand'
import { dress } from '../recipes/state'
import { GROUNDS, court, garden } from '../recipes/yard'
import type { Style } from '../styles'
import { TALLEST, type Rank } from '../weights'

/** The most storeys a house has, so that a tower never stands alone in a hamlet. */
const STOREYS: Record<Rank, number> = { hamlet: 3, town: 4, city: 5, metropolis: 6 }

export interface Place { lot: Lot; style: Style; colour: string; rank: Rank }

/** Storeys that neighbours gain, and how much more closely they stand, as the whole town grows. */
const RISE: Record<Rank, number> = { hamlet: 0, town: 0, city: 1, metropolis: 2 }
/** Metres of street that a small and a big deal take. A good one takes the whole front. */
const SHARE = { small: 7.2, big: 9.6, good: 99 }
/** The least a good deal is drawn for. Where there is less room it is drawn smaller. */
const LEAST = { small: 5, big: 7, good: 12.5 }

/** Level ground with a wall round it where the land falls away. */
export function level(bag: Bag, { wide, deep, foot, bow }: Pick<Lot, 'wide' | 'deep' | 'foot' | 'bow'>, style: Style, front = 0) {
  const n = bow > 0.15 ? 6 : 1
  const edge = (i: number): [number, number] => { const x = -wide / 2 + (wide * i) / n; return [x, front - curve(x, wide, bow)] }
  for (let i = 0; i < n; i++) {
    const [[a, p], [b, q]] = [edge(i), edge(i + 1)]
    bag.quad([a, 0, p], [b, 0, q], [b, 0, -deep], [a, 0, -deep], { ...style.greens[0], rgb: style.greens[0].rgb.map((v, k) => (v + style.greens[1].rgb[k]) / 2) as unknown as [number, number, number] })
    if (foot > 0.3) bag.quad([a, -foot, p], [b, -foot, q], [b, 0, q], [a, 0, p], style.stone)
  }
  if (foot <= 0.3) return
  for (const s of [-1, 1]) { const x = (s * wide) / 2; const [z0, z1] = [-deep, edge(s < 0 ? 0 : n)[1]]; if (s > 0) bag.quad([x, -foot, z1], [x, -foot, z0], [x, 0, z0], [x, 0, z1], style.stone); else bag.quad([x, -foot, z0], [x, -foot, z1], [x, 0, z1], [x, 0, z0], style.stone) }
  bag.quad([wide / 2, -foot, -deep], [-wide / 2, -foot, -deep], [-wide / 2, 0, -deep], [wide / 2, 0, -deep], style.stone)
}
const curve = (x: number, wide: number, bow: number) => bow * (1 - ((2 * x) / wide) ** 2)
/** Draws something with its middle at `x` along a front that may bend. */
const onFront = (bag: Bag, x: number, { wide, bow }: Lot, draw: () => void, z = 0) => bag.at(x, 0, z - curve(x, wide, bow), -Math.atan((8 * bow * x) / (wide * wide)), draw)

/** Houses of nobody's, from x0 to x1 along a front. They have plain boards over their shops and no colour of anybody's. */
export function neighbours(bag: Bag, r: Dice, lot: Lot, { style, x0, x1, floors, deep, foot, z = 0, party, shops, colour }: { style: Style; x0: number; x1: number; floors: number; deep: number; foot: number; z?: number; party: readonly [boolean, boolean]; shops: number; colour: string }): number {
  const n = Math.max(1, Math.round((x1 - x0) / style.front))
  if (x1 - x0 < 2.6) return 0
  let [top, last, twice] = [0, -1, '']
  for (let i = 0; i < n; i++) {
    const wide = (x1 - x0) / n
    const x = x0 + wide * (i + 0.5)
    const own = style.house(r)
    let up = floors + (r.chance(0.4) ? 1 : 0) - (r.chance(0.2) && floors > 2 ? 1 : 0)
    // never three alike in a row
    if (up === last && String(own.wall.rgb) === twice) up += up < MOST_FLOORS ? 1 : -1
    ;[last, twice] = [up, String(own.wall.rgb)]
    let door = own.door
    for (let k = 0; k < 8 && door.toLowerCase() === colour.toLowerCase(); k++) door = style.door(r)
    const shop = r.chance(shops) ? { inside: r.pick([OPENING.shop, OPENING.cafe, OPENING.shop, OPENING.workshop]), colour: r.pick(['#b9a08a', '#8a9a9a', '#a08a98']), awning: r.chance(0.5) } : null
    onFront(bag, x, lot, () => { top = Math.max(top, house(bag, { ...own, door, wide: wide + 0.05, deep, floors: Math.max(1, Math.min(MOST_FLOORS, up)), shop, foot, party: [i > 0 || party[0], i < n - 1 || party[1]] }, r).top) }, z)
  }
  return top
}

const NO_CROWN = new Set(['islet', 'lighthouse', 'viaduct', 'terminal', 'food-yard', 'storage-yard', 'food-van', 'machine-kiosk', 'caravan', 'hut', 'chalet', 'cottages', 'cinema', 'station', 'court', 'fire-station', 'bus-station-offices', 'library', 'car-wash'])

/** What a block of weight 5 has on its roof: a lantern with a light in it, a clock, or trees where the roof is level. */
function crown(bag: Bag, body: Body, r: Dice, high: boolean) {
  const [x, z] = [body.x + (body.wide > 6 ? body.wide * 0.22 : 0), body.front - body.deep / 2]
  if (body.flat) return bag.at(0, body.eaves + 0.2, 0, 0, () => { for (const u of [-0.3, 0.1]) tree(bag, body.x + body.wide * u, 0, z, 'round', 3.4, r) })
  const y = body.top - 0.7
  const q = high ? 1.25 : 0.95
  bag.as('roof', () => {
    if (high) {
      bag.box([x - q, x + q], [y - 1.4, y + 3], [z - q, z + q], ink(K.plaster, '#ead8c8'), 'b')
      for (let i = 0; i < 4; i++) bag.at(x, y + 1.7, z, (i * Math.PI) / 2, () => clock(bag, (u, v) => [u, v, q + 0.05], 0.82))
      bag.box([x - q - 0.2, x + q + 0.2], [y + 3, y + 3.2], [z - q - 0.2, z + q + 0.2], PALE, '')
    }
    const base = high ? y + 3.2 : y
    bag.lathe(x, z, [[q * 0.9, base - (high ? 0 : 0.6)], [q * 0.9, base + 0.3]], PALE, 8)
    bag.lathe(x, z, [[q * 0.72, base + 0.3], [q * 0.72, base + 1.7]], bulb(1.7, '#ffcf94'), 8)
    bag.lathe(x, z, [[q * 1.05, base + 1.7], [q * 0.75, base + 2.2], [0.08, base + 3], [0, base + 3.9]], COPPER, 8)
  })
  bag.shadeRound(x, z, q, y + (high ? 5 : 2.4))
}

/** Draws a whole block. Its lot's front is z = 0. */
export function drawBlock(bag: Bag, block: Block, { lot, style, colour, rank }: Place) {
  const r = dice(block.look)
  const { wide, foot } = lot
  // boats are laid up by the water: further up the hill the same ground is an allotment or a meadow
  const ground = block.ground === 'boatyard' && lot.high > 3 ? (block.look % 2 < 1 ? 'allotment' : 'meadow') : block.ground
  bag.at(lot.at[0], lot.high, lot.at[1], lot.turn, () => {
    const { buildings } = block
    const rise = RISE[rank]
    level(bag, lot, style)
    // the deepest part of a bent front comes off everything behind it
    const deep = lot.deep - lot.bow
    if (!block.weight || !buildings.length) {
      // still open ground, with a few of a city's houses looking over it
      const end = r.chance(0.5) ? -1 : 1
      const row = rise ? Math.min(wide * 0.58, style.front * (1 + rise)) : 0
      if (row) neighbours(bag, r, lot, { style, x0: end < 0 ? -wide / 2 : wide / 2 - row, x1: end < 0 ? -wide / 2 + row : wide / 2, floors: (style.low ? 1 : 2) + rise, deep: 6.6, foot, party: [false, false], shops: 0.3, colour })
      const own = row ? row + 0.3 : 0
      return bag.at(0, 0, -lot.bow, 0, () => GROUNDS[ground](bag, { x0: -wide / 2 + 0.2 + (end < 0 ? own : 0), x1: wide / 2 - 0.2 - (end > 0 ? own : 0), z0: -deep + 0.2, z1: -0.2, r, style }))
    }
    const weight = Math.min(6, block.weight + rise)

    const good = buildings[0].deal === 'good'
    const back = weight >= 5 && !good && deep > 9.4 ? 3.7 : 0
    const side = weight >= 4 && !good ? 3.4 : 0
    const end = r.chance(0.5) ? -1 : 1

    // who stands where along the front
    const shares = buildings.map(({ deal }) => SHARE[deal])
    const free = good && buildings.length < 2 ? 0 : weight < 2 ? 0 : weight === 2 ? Math.min(5, wide - Math.min(shares[0], 8.6)) : wide - Math.min(wide, shares.reduce((sum, share) => sum + share, 0))
    const filled = free > 2.6
    const owned = wide - (filled ? free : 0)
    const total = shares.reduce((sum, share) => sum + Math.min(share, wide), 0)
    let x = end < 0 ? -wide / 2 : wide / 2 - owned
    buildings.forEach((building, i) => {
      const own = (owned * Math.min(SHARE[building.deal], wide)) / total
      const middle = x + own / 2
      const least = LEAST[building.deal]
      const size = Math.min(1, own / least)
      const party = [filled && weight >= 3 && end > 0 && i === 0, filled && weight >= 3 && end < 0 && i === buildings.length - 1] as const
      const stand: Stand = {
        r: dice(building.look), style, colour, wide: own / size, deep: (deep - back) / size, foot, building, party, most: STOREYS[rank],
        taller: Math.min(3, building.level + (weight >= 4 && !good ? 1 : 0) + (block.weight >= 6 ? 1 : 0)),
      }
      onFront(bag, middle, lot, () => {
        const body = drawBuilding(bag, stand, building)
        if (block.weight >= 5 && i === 0 && !NO_CROWN.has(building.base) && building.stage < 2) crown(bag, body, dice(building.look + 1), block.weight >= 6 && body.top + 6 < TALLEST[rank])
        dress(bag, stand, body, building)
      })
      x += own
    })

    if (filled) {
      const [x0, x1] = end < 0 ? [wide / 2 - free, wide / 2] : [-wide / 2, -wide / 2 + free]
      const floors = Math.min(style.low ? 3 : 5, (style.low ? 1 : 2) + (weight >= 4 ? 1 : 0) + (weight >= 6 ? 1 : 0) + rise)
      const front = back || side ? 6 : 6.8
      if (weight === 2) {
        neighbours(bag, r, lot, { style, x0, x1, floors, deep: 6.4, foot, party: [false, false], shops: 0, colour })
        onFront(bag, end < 0 ? x0 - 0.2 : x1 + 0.2, lot, () => lampPost(bag, 0, 0, 0.9))
      } else neighbours(bag, r, lot, { style, x0, x1, floors, deep: front, foot, party: end < 0 ? [true, false] : [false, true], shops: rise ? 0.6 : 0.35, colour })
      const [yard0, yard1] = [-deep + back, -front - lot.bow]
      const [inner0, inner1] = [x0 + (end > 0 ? side : 0.1), x1 - (end < 0 ? side : 0.1)]
      // a wing down the far side, looking out
      if (side && yard1 - yard0 > 3) bag.at(end < 0 ? x1 : x0, 0, (yard0 + yard1) / 2, (-end * Math.PI) / 2, () => neighbours(bag, r, { ...lot, wide: 99, bow: 0 }, { style, x0: -(yard1 - yard0) / 2, x1: (yard1 - yard0) / 2, floors: Math.max(2, floors - 1), deep: side, foot, party: [true, true], shops: 0, colour }))
      if (inner1 - inner0 > 1.6 && yard1 - yard0 > 1.4) {
        const patch = { x0: inner0, x1: inner1, z0: yard0, z1: yard1 - 0.2, r, style }
        if (weight >= 4) { court(bag, patch); if (yard1 - yard0 > 2.4) washing(bag, inner0 + 0.3, inner1 - 0.3, (yard0 + yard1) / 2 - 0.6, r, undefined, 3) } else garden(bag, patch, { open: true })
      }
    }
    // the back row, looking the other way, with a gap for a gate and a tree
    if (back) bag.at(0, 0, -deep, Math.PI, () => {
      const floors = Math.min(style.low ? 3 : 5, (style.low ? 1 : 2) + rise + (weight >= 6 ? 1 : 0))
      const gap = 1.7
      const cut = r.between(-wide * 0.16, wide * 0.16)
      const plan = { ...lot, wide: 99, bow: 0 }
      neighbours(bag, r, plan, { style, x0: -wide / 2, x1: cut - gap / 2, floors, deep: back, foot, party: [false, false], shops: 0.2, colour })
      neighbours(bag, r, plan, { style, x0: cut + gap / 2, x1: wide / 2, floors, deep: back, foot, party: [false, false], shops: 0.2, colour })
      hedge(bag, cut - gap / 2 + 0.1, cut - 0.45, 0, 0.4, 0.9)
      hedge(bag, cut + 0.45, cut + gap / 2 - 0.1, 0, 0.4, 0.9)
    })
    else {
      // trees at the back, so that every block is a fifth green however full its front is
      const n = Math.floor(wide / 3.6)
      for (let i = 0; i < n; i++) if (!r.chance(0.25)) tree(bag, -wide / 2 + (wide * (i + 0.5)) / n, 0, -lot.deep + 0.8, r.chance(0.5) ? r.pick(style.trees) : 'bush', r.between(1.4, 1.9) * (r.chance(0.5) ? 2 : 1), r)
      fence(bag, [-wide / 2, -lot.deep + 0.15], [wide / 2, -lot.deep + 0.15], style.stone, 'wall', 0.8)
    }
    if (weight >= 3) for (let i = 0; i < 1 + rise; i++) person(bag, r.between(-wide / 2 + 1, wide / 2 - 1), 1 + r() * 0.8, r.pick(['#7a8fa8', '#b07a94', '#c98a6a', '#5d6f5a', '#46405f']), r() * 6)
    if (weight >= 4 && r.chance(0.6)) table(bag, r.between(-wide / 3, wide / 3), 1.5, plain('#c9b4a4'))
  })
}

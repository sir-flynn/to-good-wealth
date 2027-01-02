// One block of a town: its ground, and what a player owns there. The neighbours who move in because of it are in neighbours.ts.
import type { Block } from '../describe'
import type { Bag } from '../kit/bag'
import { dice, type Dice } from '../kit/dice'
import { COPPER, K, PALE, bulb, ink } from '../kit/inks'
import { clock } from '../kit/masonry'
import { tree } from '../kit/trees'
import type { Lot } from '../plans/plan'
import { drawBuilding } from '../recipes/all'
import type { Body, Stand } from '../recipes/stand'
import { dress } from '../recipes/state'
import { GROUNDS } from '../recipes/yard'
import type { Style } from '../styles'
import { BLOCKS } from '../weights'
import { curve, onFront, sharesOf } from './shares'

/**
 * The most storeys a building has on a block of each weight, so that a tower never stands alone. It goes by its own block and not by the
 * town, or every building would grow when somebody bought something at the other end of it.
 */
const STOREYS = [0, 3, 4, 4, 5, 6, 6]
/** Metres to the top of the highest clock on a full block. */
const HIGHEST_CLOCK = 30
/** The least that each sort of deal is drawn for. Where there is less room it is drawn smaller. */
const LEAST = { small: 5, big: 7, good: 12.5 }

export interface Place { lot: Lot; style: Style; colour: string }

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

/** What grows on an empty block. Boats are laid up by the water: further up the hill the same ground is an allotment or a meadow. */
export const groundOf = ({ ground, look }: Block, high: number) => (ground === 'boatyard' && high > 3 ? (look % 4 < 2 ? 'allotment' : 'meadow') : ground)

/** Draws a block and what is owned there, from that alone: nothing here may ask how large the town is. Its lot's front is z = 0. */
export function drawBlock(bag: Bag, block: Block, { lot, style, colour }: Place) {
  const { buildings, weight } = block
  const { owned, open, deep } = sharesOf(block, lot)
  bag.at(lot.at[0], lot.high, lot.at[1], lot.turn, () => {
    level(bag, lot, style)
    if (open) return bag.at(0, 0, -lot.bow, 0, () => GROUNDS[groundOf(block, lot.high)](bag, { x0: open.x0 + 0.2, x1: open.x1 - 0.2, z0: -deep + 0.2, z1: -0.2, r: dice(block.look), style }))
    buildings.forEach((building, i) => {
      const { x0, x1, deep: ground, lean } = owned[i]
      const size = Math.min(1, (x1 - x0) / LEAST[building.deal])
      const stand: Stand = {
        r: dice(building.look), style, colour, wide: (x1 - x0) / size, deep: ground / size, foot: lot.foot, building, party: [false, false], most: STOREYS[Math.min(6, weight)],
        lean,
        taller: Math.min(3, building.level + (weight >= 4 && building.deal !== 'good' ? 1 : 0) + (weight >= 6 ? 1 : 0)),
      }
      onFront(bag, (x0 + x1) / 2, lot, () => {
        const body = drawBuilding(bag, stand, building)
        if (weight >= 5 && building.plot < BLOCKS && !NO_CROWN.has(building.base) && building.stage < 2) crown(bag, body, dice(building.look + 1), weight >= 6 && body.top + 6 < HIGHEST_CLOCK)
        dress(bag, stand, body, building)
      })
    })
  })
}

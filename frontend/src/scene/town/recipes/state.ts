// What a building looks like while things are happening to it. Trouble dims a building and puts a bucket outside; nothing is ever boarded up.
import type { Bag } from '../kit/bag'
import { COPPER, GILT, IRON, K, PALE, STONE, TIMBER, WOOD, bulb, ink, plain } from '../kit/inks'
import { bucket, flagpole, ladder, lampPost, person, strung } from '../kit/things'
import { tree } from '../kit/trees'
import { bird } from './props'
import type { Body, Stand } from './stand'

/** Scaffolding along the front and one side, with the owner's cloth on its upper part so that the lit windows below still show. */
export function scaffolding(bag: Bag, body: Body, colour: string, { stopped }: { stopped: boolean }) {
  const high = Math.min(body.eaves + 0.9, 14)
  const [x0, x1, z] = [body.x - body.wide / 2 - 0.3, body.x + body.wide / 2 + 0.3, body.front]
  const steel = plain('#a79fb0')
  const bays = Math.max(2, Math.round((x1 - x0) / 2.1))
  const lifts = Math.max(1, Math.floor((high - 0.4) / 2.2))
  bag.as('fittings', () => {
    for (let i = 0; i <= bays; i++) for (const out of [0.45, 1.35]) { const x = x0 + ((x1 - x0) * i) / bays; bag.rod([x, 0, z + out], [x, high + 0.9, z + out], 0.07, 0.07, steel, 4) }
    for (let k = 1; k <= lifts; k++) {
      const y = k * 2.2
      bag.box([x0 - 0.1, x1 + 0.1], [y - 0.1, y], [z + 0.4, z + 1.4], ink(K.boards, '#b8946f', 0.24), '')
      bag.rod([x0, y + 0.95, z + 1.35], [x1, y + 0.95, z + 1.35], 0.055, 0.055, steel, 4)
      if (k % 2) bag.rod([x0, y - 2.1, z + 1.38], [x0 + (x1 - x0) / bays, y, z + 1.38], 0.055, 0.055, steel, 4)
    }
    // taut sheets, laced on, over the upper lifts
    const from = Math.max(2.3, high * 0.45)
    const sheet = ink(K.cloth, stopped ? '#e2d8de' : colour, 1.4, 0.1)
    for (let i = 0; i < bays; i++) if (!stopped || i % 2 === 0) {
      const [a, b] = [x0 + ((x1 - x0) * i) / bays + 0.08, x0 + ((x1 - x0) * (i + 1)) / bays - 0.08]
      bag.quad([a, from, z + 1.42], [b, from, z + 1.42], [b, high + 0.6, z + 1.42], [a, high + 0.6, z + 1.42], sheet, [[0, 0], [b - a, 0], [b - a, high - from], [0, high - from]])
    }
    if (stopped) { bag.blob([x1 - 0.2, 2.5, z + 1.5], [0.17, 0.22, 0.17], bulb(5), undefined, 0, 0); bag.glow(x1 - 0.2, z + 1.7, 4, 0.9) }
  })
  if (stopped) return
  // a skip, and two builders with a view on it
  const s = body.x + body.wide * 0.16
  const yellow = plain('#d9a03f')
  bag.at(s, 0, z + 2.5, 0.06, () => {
    for (const k of [-1, 1]) { const by = [[-1.3, 0.12, k * 0.62], [1.3, 0.12, k * 0.62], [1.7, 1.05, k * 0.75], [-1.7, 1.05, k * 0.75]] as const; if (k > 0) bag.quad(by[0], by[1], by[2], by[3], yellow); else bag.quad(by[1], by[0], by[3], by[2], yellow) }
    bag.quad([1.3, 0.12, 0.62], [1.3, 0.12, -0.62], [1.7, 1.05, -0.75], [1.7, 1.05, 0.75], yellow)
    bag.quad([-1.3, 0.12, -0.62], [-1.3, 0.12, 0.62], [-1.7, 1.05, 0.75], [-1.7, 1.05, -0.75], yellow)
    bag.quad([-1.6, 0.85, 0.7], [1.6, 0.85, 0.7], [1.6, 0.85, -0.7], [-1.6, 0.85, -0.7], ink(K.rock, '#a08088'))
    bag.rod([-0.6, 0.8, 0], [0.7, 1.7, -0.2], 0.08, 0.08, TIMBER)
  })
  person(bag, s - 2.6, z + 2.2, '#e0803a', 0.9)
  person(bag, s - 1.9, z + 2.9, '#e0803a', -2)
  if (lifts > 0) person(bag, body.x - body.wide * 0.24, z + 0.9, '#e0803a', 2.8, 2.2)
}

/** One ladder, one sheet and one man with a radio. */
export function cheapWorks(bag: Bag, body: Body) {
  const [x, z] = [body.x - body.wide * 0.22, body.front]
  const high = Math.min(body.eaves, 6.4)
  ladder(bag, x, z + 0.1, high)
  const by = ink(K.cloth, '#dfe3ea', 0.9, 0.06)
  bag.quad([x + 0.5, high * 0.42, z + 0.3], [x + 0.5 + body.wide * 0.4, high * 0.42, z + 0.34], [x + 0.5 + body.wide * 0.4, high - 0.1, z + 0.12], [x + 0.5, high, z + 0.12], by, [[0, 0], [3, 0], [3, 3], [0, 3]])
  person(bag, x + 1.1, z + 1.9, '#5f7a9a', 0.3)
  bag.box([x + 1.6, x + 2.2], [0, 0.4], [z + 1.7, z + 1.95], plain('#a6483e'), 'b')
  bag.rod([x + 2.1, 0.4, z + 1.8], [x + 2.4, 1, z + 1.8], 0.02, 0.02, IRON, 3)
  bucket(bag, x - 0.8, z + 1.2, '#efe4e2')
}

/** Needs seeing to: paler and dimmer already, and by its shape too. */
export function runDown(bag: Bag, body: Body) {
  ladder(bag, body.x + body.wide * 0.3, body.front + 0.1, Math.min(body.eaves + 0.4, 7))
  bucket(bag, body.x + body.wide * 0.3 - 0.9, body.front + 1.1, '#7d95a8')
  for (const [u, big] of [[-0.42, 0.34], [-0.3, 0.24], [0.44, 0.3]]) bag.blob([body.x + body.wide * u, 0.18, body.front + 0.35], [big, big * 0.9, big * 0.7], ink(K.leaf, '#8a9a58'))
}

/** Listed on the stock market: a bell in a turret, gilt, a small flag and bunting. */
export function listed(bag: Bag, body: Body, colour: string) {
  const [x, z, y] = [body.x, body.front - Math.min(2.2, body.deep / 2), Math.max(body.eaves + 0.4, body.top - 1.1)]
  bag.as('roof', () => {
    bag.box([x - 0.75, x + 0.75], [y - 1, y + 0.7], [z - 0.75, z + 0.75], PALE, 'b')
    bag.box([x - 0.95, x + 0.95], [y + 0.7, y + 0.86], [z - 0.95, z + 0.95], GILT, '')
    for (const u of [-0.62, 0.62]) for (const v of [-0.62, 0.62]) bag.box([x + u - 0.1, x + u + 0.1], [y + 0.86, y + 2.2], [z + v - 0.1, z + v + 0.1], PALE, 'tb')
    bag.lathe(x, z, [[0.42, y + 1.15], [0.3, y + 1.4], [0.24, y + 1.75], [0, y + 1.95]], GILT, 9)
    bag.box([x - 0.95, x + 0.95], [y + 2.2, y + 2.35], [z - 0.95, z + 0.95], PALE, '')
    bag.lathe(x, z, [[1.25, y + 2.35], [0.7, y + 3], [0.12, y + 4.2]], COPPER, 4, Math.PI / 4)
    flagpole(bag, x, y + 4, z, 1.9, colour, 1.3)
  })
  bag.shade(x - 0.9, x + 0.9, z - 0.9, z + 0.9, y + 3)
  const [a, b, h] = [x - body.wide / 2, x + body.wide / 2, Math.min(4.3, body.eaves - 0.3)]
  strung(bag, [a, h, body.front + 0.4], [b, h, body.front + 0.4], 'bunting', colour)
  bag.box([a + 0.2, b - 0.2], [body.eaves - 0.34, body.eaves - 0.16], [body.front, body.front + 0.12], GILT, '')
}

/** What friends have given for the garden, standing where the garden is. */
export function gifts(bag: Bag, stand: Stand, body: Body, given: readonly string[]) {
  const side = body.x > 0.5 ? -1 : 1
  given.forEach((gift, i) => {
    const x = Math.abs(body.x) > 0.5 || body.wide < stand.wide - 3 ? side * (stand.wide / 2 - 1.3 - (i % 2) * 1.7) : -stand.wide / 2 + 0.9 + i * 1.8
    const z = body.wide < stand.wide - 3 ? -1.6 - Math.floor(i / 2) * 1.9 : body.front + 1.1
    bag.at(x, 0, z, 0, () => (Object.hasOwn(GIFTS, gift) ? GIFTS[gift] : GIFTS.urn)(bag, stand))
  })
}
const stoneRing = (bag: Bag, wide: number, high: number) => bag.lathe(0, 0, [[wide, 0], [wide, high], [wide - 0.2, high], [wide - 0.24, high - 0.16], [0, high - 0.16]], STONE, 14)
export const GIFTS: Record<string, (bag: Bag, stand: Stand) => void> = {
  gnome(bag) {
    bag.lathe(0, 0, [[0.3, 0], [0.34, 0.25], [0.22, 0.75]], plain('#46617f'), 9)
    bag.blob([0, 0.92, 0], [0.2, 0.2, 0.2], plain('#e0b59c'), undefined, 0, 1)
    bag.blob([0, 0.76, 0.13], [0.17, 0.24, 0.1], plain('#f4eef2'), undefined, 0, 1)
    bag.lathe(0, 0, [[0.24, 1], [0.13, 1.35], [0, 1.72]], plain('#c0392f'), 9)
    bag.box([0.34, 0.74], [0.08, 0.38], [0.05, 0.2], plain('#5a3a34'), '')
  },
  flamingo(bag) {
    const pink = plain('#ef8fa4')
    bag.rod([0, 0, 0], [0, 0.95, 0], 0.03, 0.03, pink)
    bag.blob([0, 1.12, 0], [0.24, 0.24, 0.4], pink, undefined, 0, 1)
    for (const [a, b] of [[[1.25, 0.3], [1.65, 0.42]], [[1.65, 0.42], [1.85, 0.28]], [[1.85, 0.28], [1.75, 0.5]]]) bag.rod([0, a[0], a[1]], [0, b[0], b[1]], 0.07, 0.055, pink, 5)
    bag.rod([0, 1.76, 0.48], [0, 1.6, 0.6], 0.055, 0.02, IRON, 4)
  },
  swan(bag) {
    const white = plain('#f6f2f6')
    bag.blob([0, 0.62, 0], [0.62, 0.55, 1.05], white, undefined, 0, 1)
    for (const s of [-1, 1]) bag.blob([s * 0.5, 0.86, -0.2], [0.18, 0.44, 0.85], white, undefined, 0, 1)
    for (const [a, b, q] of [[[0.8, 0.75], [1.5, 1.05], 0.22], [[1.5, 1.05], [2.1, 0.85], 0.17], [[2.1, 0.85], [2.2, 1.15], 0.16]] as const) bag.rod([0, a[0], a[1]], [0, b[0], b[1]], q, q * 0.85, white, 7)
    bag.rod([0, 2.2, 1.18], [0, 2.08, 1.5], 0.1, 0.04, plain('#e7a04f'), 5)
  },
  sundial(bag) {
    bag.lathe(0, 0, [[0.42, 0], [0.42, 0.12], [0.17, 0.24], [0.15, 0.8], [0.42, 0.92], [0.42, 1], [0, 1]], STONE, 12)
    bag.triangle([-0.02, 1, 0.3], [0, 1, -0.26], [0, 1.42, -0.26], COPPER)
  },
  bench(bag) {
    bag.box([-0.9, 0.9], [0.42, 0.5], [-0.22, 0.24], WOOD, '')
    bag.box([-0.9, 0.9], [0.62, 0.95], [-0.28, -0.2], WOOD, '')
    for (const x of [-0.75, 0.75]) bag.box([x - 0.05, x + 0.05], [0, 0.95], [-0.26, 0.2], IRON, 'b')
  },
  fountain(bag) {
    stoneRing(bag, 1.15, 0.5)
    bag.lathe(0, 0, [[0.2, 0.3], [0.16, 1], [0.62, 1.12], [0.66, 1.24], [0, 1.18]], STONE, 12)
    bag.lathe(0, 0, [[0.05, 1.2], [0.1, 1.75], [0.32, 1.7], [0.5, 1.2]], ink(K.glasshouse, '#dfeaf2'), 9)
    bag.lathe(0, 0, [[0, 0.36], [0.9, 0.36]], ink(K.water, '#6d7fa0'), 12)
  },
  arch(bag, { r }) {
    for (const x of [-0.85, 0.85]) bag.rod([x, 0, 0], [x, 2.1, 0], 0.07, 0.07, PALE)
    for (let i = 0; i < 6; i++) { const [a, b] = [(i / 6) * Math.PI, ((i + 1) / 6) * Math.PI]; bag.rod([Math.cos(a) * 0.85, 2.1 + Math.sin(a) * 0.7, 0], [Math.cos(b) * 0.85, 2.1 + Math.sin(b) * 0.7, 0], 0.07, 0.07, PALE); bag.blob([Math.cos(a) * 0.87, 2.1 + Math.sin(a) * 0.72, 0], [0.26, 0.24, 0.2], ink(K.flowers, '#d9738a', i), r, 0.2, 0) }
  },
  /** For a gift this page has never heard of. */
  urn(bag, { r }) {
    bag.lathe(0, 0, [[0.34, 0], [0.34, 0.2], [0.14, 0.35], [0.4, 0.85], [0.46, 0.95], [0, 0.9]], STONE, 12)
    tree(bag, 0, 0.8, 0, 'bush', 0.9, r)
  },
}

/** Everything that says how a building is getting on. */
export function dress(bag: Bag, stand: Stand, body: Body, { stage, works, runDown: tired, garden }: { stage: number; works: { cheap: boolean; stopped: boolean } | null; runDown: boolean; garden: readonly string[] }) {
  if (stage === 2) listed(bag, body, stand.colour)
  if (works && works.cheap && !works.stopped) cheapWorks(bag, body)
  else if (works) scaffolding(bag, body, stand.colour, works)
  else if (tired) runDown(bag, body)
  if (garden.length) gifts(bag, stand, body, garden)
  if (stage === 1) { bird(bag, body.x + body.wide * 0.3, body.eaves + 0.2, body.front + 0.1, 0.4, '#efe9ee', 0.8); lampPost(bag, body.x - body.wide / 2 - 0.2, 0, body.front + 1.1, 3) }
}

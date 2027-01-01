import type { Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import { CU, CV } from './measures'
import type { Stage } from './stage'

// The new quarter about the stadium: blocks of flats in brick, bronze and pale stone, each of its own height, an arena under a curved roof, and the railway.

const RAD = Math.PI / 180
/** The middle of a block so many metres off in a direction, in degrees from the north. */
const off = (far: number, way: number): Spot => [Math.sin(way * RAD) * far, -Math.cos(way * RAD) * far]

interface Block { at: Spot; wide: number; deep: number; high: number; colour: string; /** Balconies on the sides that look to the stadium and the walk. */ balconies?: boolean }
const [BRICK, SAND, BRONZE, PALE, GREY, RUST] = ['#9a6a55', '#c2ae90', '#8a7766', '#cfcac0', '#9a9fa5', '#a5745c']
export const BLOCKS: Block[] = [
  { at: off(190, 318), wide: 30, deep: 46, high: 38, colour: BRICK, balconies: true }, { at: off(222, 24), wide: 34, deep: 50, high: 40, colour: PALE, balconies: true },
  { at: off(250, 335), wide: 36, deep: 26, high: 25, colour: SAND, balconies: true }, { at: off(286, 15), wide: 42, deep: 24, high: 24, colour: BRONZE, balconies: true },
  { at: off(330, 350), wide: 30, deep: 44, high: 31, colour: RUST, balconies: true }, { at: off(352, 9), wide: 30, deep: 40, high: 22, colour: GREY },
  { at: off(420, 352), wide: 34, deep: 50, high: 27, colour: PALE, balconies: true }, { at: off(430, 8), wide: 34, deep: 46, high: 34, colour: BRICK, balconies: true },
  { at: off(510, 353), wide: 30, deep: 60, high: 20, colour: BRONZE }, { at: off(246, 282), wide: 40, deep: 40, high: 22, colour: GREY },
  { at: off(262, 78), wide: 46, deep: 30, high: 25, colour: SAND }, { at: off(250, 50), wide: 30, deep: 34, high: 20, colour: RUST },
  { at: off(545, 14), wide: 26, deep: 26, high: 87, colour: PALE, balconies: true }, { at: off(575, 24), wide: 26, deep: 28, high: 72, colour: BRONZE, balconies: true },
  { at: off(590, 36), wide: 28, deep: 24, high: 62, colour: BRICK }, { at: off(630, 47), wide: 26, deep: 26, high: 76, colour: SAND }, { at: off(620, 346), wide: 24, deep: 30, high: 60, colour: GREY },
]
/** The arena beside the walk, and where its footprint has to be clear. */
const ARENA = { at: off(320, 317), wide: 96, deep: 74, high: 15, rise: 13 }

/** What the map has where these stand. */
export const TAKEN = [...BLOCKS.map(({ at: [u, v], wide, deep }) => rect(u - wide / 2 - 6, v - deep / 2 - 6, u + wide / 2 + 6, v + deep / 2 + 6)), rect(ARENA.at[0] - 54, ARENA.at[1] - 43, ARENA.at[0] + 54, ARENA.at[1] + 43)]

const STOREY = 3.15
export function neighbours(stage: Stage) {
  const { at, floor, whole, plant } = stage
  const walls = new Mass(true)
  const roofs = new Mass()
  const random = chance(1948)
  const { k, done } = stage.kit('neighbours')
  const ground = (u: number, v: number) => at(u, v) - floor
  const body = (ring: Spot[], foot: number, storeys: number, colour: string, bay = 3.2) => {
    const top = foot + storeys * STOREY + 0.9
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      walls.wall(a, b, foot - 4, foot, top, colour, [long / Math.max(1, Math.round(long / bay)), STOREY, storeys, random() * 40])
    })
    return top
  }
  for (const { at: [u, v], wide, deep, high, colour, balconies } of BLOCKS) {
    const foot = ground(u, v)
    const storeys = Math.round(high / STOREY)
    const ring = rect(u - wide / 2, v - deep / 2, u + wide / 2, v + deep / 2)
    const upper = Math.max(2, Math.round(storeys * 0.12))
    const top = body(ring, foot, storeys - upper, colour)
    roofs.cap(ring, top - 0.6, '#77777a')
    // the top floors stand back, in another colour
    const set = rect(u - wide / 2 + 3, v - deep / 2 + 3, u + wide / 2 - 3, v + deep / 2 - 3)
    const crest = body(set, top - 0.6, upper, colour === PALE ? '#8f8a84' : PALE)
    roofs.cap(set, crest - 0.4, '#6d6e72')
    k.box('painted', [u - wide * 0.18, crest - 0.5, v - deep * 0.16], [u + wide * 0.18, crest + 2.4, v + deep * 0.16], '#8b8d90')
    for (const [side, edge] of [[1, v + deep / 2], [-1, v - deep / 2]] as const) k.box('painted', [u - wide / 2 - 0.15, foot + STOREY + 0.4, Math.min(edge, edge + side * 0.15)], [u + wide / 2 + 0.15, foot + STOREY + 0.75, Math.max(edge, edge + side * 0.15)], '#d8d4ca', '')
    if (!balconies || !whole) continue
    const way = u > 0 ? -1 : 1 // towards the walk
    for (let floorNo = 1; floorNo < storeys - upper; floorNo++) {
      const y = foot + floorNo * STOREY
      const slab = (u0: number, v0: number, u1: number, v1: number) => {
        k.box('painted', [u0, y - 0.1, v0], [u1, y + 0.12, v1], '#d8d4ca', '')
        k.box('skin', [u0, y + 0.12, v0], [u1, y + 1.05, v1], '#6f7c84', 'bt')
      }
      const edge = u + way * wide / 2
      for (const t of [-0.34, 0, 0.34]) slab(Math.min(edge, edge + way * 1.5), v + t * deep - 2.6, Math.max(edge, edge + way * 1.5), v + t * deep + 2.6)
      for (const t of [-0.28, 0.28]) slab(u + t * wide - 2.4, v + deep / 2, u + t * wide + 2.4, v + deep / 2 + 1.5)
    }
  }

  // the arena: a long hall under one curved roof, with a glass front to the south-east
  {
    const { at: [u, v], wide, deep, high, rise } = ARENA
    const foot = ground(u, v)
    const N = whole ? 18 : 10
    const arch = (i: number): Spot => { const t = i / N * 2 - 1; return [u + t * (wide / 2 + 2), foot + high + rise * (1 - t * t)] }
    for (let i = 0; i < N; i++) {
      const [[a, y0], [b, y1]] = [arch(i), arch(i + 1)]
      const [n, f] = [v - deep / 2 - 3, v + deep / 2 + 3]
      k.quad('seamed', [a, y0, f], [b, y1, f], [b, y1, n], [a, y0, n], '#a7acb0')
      k.quad('skin', [a, y0 - 1.4, f], [b, y1 - 1.4, f], [b, y1, f], [a, y0, f], '#dcdad3')
      k.quad('skin', [b, y1 - 1.4, n], [a, y0 - 1.4, n], [a, y0, n], [b, y1, n], '#dcdad3')
      k.quad('skin', [b, y1 - 1.4, f], [a, y0 - 1.4, f], [a, y0 - 1.4, n], [b, y1 - 1.4, n], '#55585c')
      const [p, q] = [Math.max(u - wide / 2, a), Math.min(u + wide / 2, b)]
      k.quad('hall', [p, foot, v + deep / 2], [q, foot, v + deep / 2], [q, y1 - 1.4, v + deep / 2], [p, y0 - 1.4, v + deep / 2], '#d8dde0', [[p, 0], [q, 0], [q, y1 - 1.4 - foot], [p, y0 - 1.4 - foot]])
      k.quad('brick', [q, foot, v - deep / 2], [p, foot, v - deep / 2], [p, y0 - 1.4, v - deep / 2], [q, y1 - 1.4, v - deep / 2], '#a98a70')
    }
    for (const way of [-1, 1]) {
      const x = u + way * wide / 2
      const [a, b] = way > 0 ? [v + deep / 2, v - deep / 2] : [v - deep / 2, v + deep / 2]
      k.quad('brick', [x, foot - 3, a], [x, foot - 3, b], [x, foot + high + 1, b], [x, foot + high + 1, a], '#a98a70')
    }
  }

  // the railway to the south in its cutting, and the bank beyond it with its trees
  for (let u = -560; u < 560; u += 56) {
    const strip = (v0: number, v1: number, up: number, finish: string, colour: string) => k.quad(finish, [u, ground(u, v1) + up, v1], [u + 56, ground(u + 56, v1) + up, v1], [u + 56, ground(u + 56, v0) + up, v0], [u, ground(u, v0) + up, v0], colour)
    strip(212, 230, 0.2, 'rock', '#6b655e')
    for (const v of [214.5, 218.5, 223, 227]) for (const d of [-0.72, 0.72]) strip(v + d - 0.09, v + d + 0.09, 0.36, 'skin', '#8d8378')
  }
  const bank: { at: Spot; high: number; wide: number }[] = []
  for (let u = -500; u < 500; u += whole ? 11 : 26) bank.push({ at: [u + random() * 8, 236 + random() * 10], high: 7 + random() * 6, wide: 3 + random() * 1.6 })
  plant('broad', bank, 0)
  const green: typeof bank = []
  for (let i = 0; i < (whole ? 90 : 24); i++) { // small trees in the squares between the blocks
    const side = i % 2 ? 1 : -1
    const spot: Spot = [side * (24 + random() * 190), -190 - random() * 360]
    if (TAKEN.some((ring) => spot[0] > ring[0][0] - 1 && spot[0] < ring[2][0] + 1 && spot[1] > ring[0][1] - 1 && spot[1] < ring[2][1] + 1) || Math.hypot(spot[0] - CU, spot[1] - CV) < 186) continue
    green.push({ at: spot, high: 6 + random() * 5, wide: 2.4 + random() * 1.4 })
  }
  plant('broad', green, 1)
  done()
  const about = { receives: true, casts: false }
  stage.add(walls.shape()!, { name: 'flats walls', finish: 'facade', ...about })
  stage.add(roofs.shape()!, { name: 'flats roofs', finish: 'lead', ...about })
}

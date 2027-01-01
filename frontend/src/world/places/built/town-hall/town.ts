import { chance } from '../../kit/random'
import type { Spot } from '../../kit/building/Faces'
import { wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { apart, turned } from './draw'
import { type House, street } from './house'
import { BACK, lie, SEA, STREET, WEST } from './measures'

const [CREAM, WHITE, BLUE, BRICK, ROSY, BUFF, BROWN] = ['#d2c7af', '#d8d4ca', '#a6bac5', '#7f5344', '#8b6050', '#937a60', '#6d4a3d']
const TILES = ['#9f5d40', '#94553c', '#a66b4b', '#874f39', '#9a6348']
const SHOPS = ['#27455f', '#23402f', '#4f2b42', '#7c2a25', '#2a2c30', '#3f5f66', '#8a6a2c']

/** The low row on the north of the square, whose end turns the corner in brick, and the leaning white house over against it. */
const row: House[] = [
  { at: [-7.95, -2.3], faces: 84, wide: 6.6, deep: 6.4, y: lie(-8, -2.3), low: -2, storeys: [2.45, 2.35, 2.2], bays: [[], [-1.9, 1.2], [-1.7, 1.4]], wall: 'stucco', colour: WHITE, rise: 3.9, tiles: TILES[0], dormers: 1, stacks: [-0.96], shop: '#23262a', pane: [1, 1.35, 3, 4], ends: [false, true] },
  { at: [-8.65, 4], faces: 83, wide: 6, deep: 6.4, y: lie(-9, 4) - 0.1, low: -3, storeys: [2.5, 2.45, 2.15], bays: [[1.5], [-1.8, 0.3, 1.9], [-1.5, 1.3]], wall: 'stucco', colour: BLUE, rise: 3.7, tiles: TILES[2], dormers: 2, stacks: [0.97], door: [-1.5, '#22405a'], pane: [0.9, 1.4, 2, 4] },
  { at: [-9.4, 10], faces: 82, wide: 6.1, deep: 6.6, y: lie(-10, 10) - 0.15, low: -4, storeys: [2.6, 2.5, 2.3], bays: [[], [-1.9, 1.5], [-2, 0, 1.9]], wall: 'stucco', colour: CREAM, rise: 3.8, tiles: TILES[1], dormers: 2, shop: '#8c2c26', pane: [0.95, 1.4, 3, 4] },
  { at: [-10.1, 17], faces: 84, wide: 8, deep: 6.2, y: lie(-10, 17) - 0.2, low: -5, storeys: [2.75, 2.55, 2.4, 2.2], bays: [[], [-2.6, 0, 2.6], [-2.6, 0, 2.6], [-2.6, 0, 2.6]], wall: 'brick', colour: BRICK, rise: 2.3, tiles: TILES[3], stacks: [-0.95], shop: '#23402f', pane: [1, 1.6, 2, 2], ends: [true, false] },
]
const south: House[] = [
  { at: [8.7, 1.2], faces: -88, wide: 7.6, deep: 6.6, y: lie(8, 1.2), low: -2, storeys: [2.45, 2.35, 2.2], bays: [[-2.2, 2.3], [-2.5, -0.3, 2.2], [-2.3, 0.1, 2.5]], wall: 'stucco', colour: '#e3e0d7', rise: 3.2, tiles: TILES[1], jetty: 0.4, stacks: [0.9], door: [0.2, '#1f2b3a'], pane: [0.85, 1.25, 3, 4], ends: [true, true], lean: [0.035, 0.03, 0.02] },
  { at: [8.4, 7.3], faces: -87, wide: 4.4, deep: 5.2, y: lie(8, 7.3) - 0.1, low: -3, storeys: [2.7], bays: [[-1.1, 1.2]], wall: 'brick', colour: ROSY, rise: 1.5, tiles: TILES[4], door: [0.1, '#3c5a46'], pane: [0.9, 1.2, 3, 3] },
  { at: [8.5, 12.3], faces: -86, wide: 5.6, deep: 6.6, y: lie(8, 12.3) - 0.1, low: -4, storeys: [2.6, 2.5, 2.2], bays: [[], [-1.5, 1.4], [-1.5, 1.4]], wall: 'brick', colour: BROWN, rise: 3.1, tiles: TILES[0], stacks: [-0.94], shop: '#27455f', pane: [0.95, 1.45, 3, 4], ends: [true, false] },
  { at: [8.1, 18], faces: -88, wide: 6, deep: 7, y: lie(8, 18) - 0.15, low: -5, storeys: [2.6, 2.45, 2.1], bays: [[-1.7], [-1.8, 1.7], [-1.8, 1.7]], wall: 'stucco', colour: '#d8c79f', rise: 3.2, tiles: TILES[2], dormers: 1, stacks: [0.95], door: [1.4, '#6d2f34'], pane: [0.95, 1.4, 2, 4], ends: [false, true] },
]

/** Houses side by side along a street, no two alike. */
function terrace(seed: number, from: number, to: number, v: number, faces: 0 | 180, { base = v, low = -2, grand = 3, far = 24, tall = -1, floor }: { base?: number; low?: number; grand?: number; far?: number; /** Which of them has a storey more. */ tall?: number; /** The height of its street, where it has one of its own. */ floor?: number } = {}): (readonly [House, boolean])[] {
  const random = chance(seed)
  const of = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]
  const houses: (readonly [House, boolean])[] = []
  for (let u = from; u < to - 2;) {
    let wide = 4.6 + random() * 2.6
    if (to - u - wide < 3.6) wide = to - u
    const middle = u + wide / 2
    const plaster = random() < 0.36
    const floors = houses.length === tall ? 4 : grand + (random() < 0.25 ? -1 : 0)
    const shop = random() < 0.62
    const bays = wide > 6 ? 3 : 2
    const spread = Array.from({ length: bays }, (_, i) => ((i + 0.5) / bays - 0.5) * wide * 0.92)
    houses.push([{
      at: [middle, v + (random() - 0.5) * 0.25], faces, wide, deep: 6.6 + random() * 1.4, y: floor ?? lie(middle, base), low, storeys: [2.8, 2.6 + random() * 0.3, 2.3 + random() * 0.3, 2.3].slice(0, floors), bays: [spread, spread, spread], wall: plaster ? 'stucco' : 'brick',
      colour: plaster ? of([CREAM, WHITE, '#cfd6cf', '#d9c0a0']) : of([BRICK, ROSY, BUFF, BROWN]), rise: 2.5 + random() * 1.1, tiles: of(TILES), ...(random() < 0.16 && { slates: true as const, tiles: '#5b6067' }), dormers: random() < 0.34 ? 1 : 0, stacks: [0.94],
      ...(shop ? { shop: of(SHOPS) } : { door: [spread[0], of(SHOPS)] as const }), pane: [0.95, 1.5, random() < 0.5 ? 2 : 3, random() < 0.4 ? 2 : 4], behind: true,
    }, Math.abs(middle) < far])
    u += wide
  }
  return houses
}

/** The houses round the square and along the streets that leave it. What is further off is the map's. */
export function town({ to, whole, k }: Work) {
  const random = chance(199)
  const near = [...row, ...south].map((each) => [each, true] as const)
  street(to, near, random, k.fine, 'own row')
  const streets = [
    ...terrace(7, -45, 45, BACK, 0, { low: -0.4 }),
    ...terrace(11, -45, -14.8, STREET + 0.1, 180), ...terrace(12, 15.8, 45, STREET + 0.1, 180),
    ...terrace(13, -45, -17.8, 20.6, 0, { low: -5, tall: 3 }), ...terrace(14, 15.6, 45, 20.6, 0, { low: -5, tall: 0 }),
    ...terrace(15, -45, -6, WEST, 180, { low: -6.5 }), ...terrace(16, 4.6, 45, WEST, 180, { low: -6.5 }),
    // the last row stands with its feet in the harbour
    ...terrace(17, -46, -5.6, 59, 0, { low: SEA - 3, floor: SEA + 3.1, far: 0 }), ...terrace(18, 4.4, 46, 59, 0, { low: SEA - 3, floor: SEA + 3.3, far: 0 }),
  ]
  street(to, streets.map(([house, close]) => [house, close && whole] as const), random, k.fine, 'own streets')
}

/** Boxes of flowers under some windows of the square, and pots beside its doors. */
export function posies(work: Work) {
  const random = chance(23)
  const spots: Parameters<Work['flowers']>[0][number][] = []
  const tones = ['#b93a52', '#d9d3c4', '#7d5aa0', '#c9683a', '#d7a9b8', '#c9a63c']
  const bloom = (u: number, y: number, v: number) => spots.push({ at: [u, v], y, size: work.whole ? 0.26 + random() * 0.08 : 0.42, colour: random() < 0.34 ? '#5f7d42' : tones[Math.floor(random() * tones.length)] })
  apart(work, 'own pots', (k) => {
    const box = (house: House, p: number, y: number, wide: number) => {
      const t = house.faces * Math.PI / 180
      const at = (along: number, out: number): Spot => [house.at[0] + Math.cos(t) * (p + along) + Math.sin(t) * out, house.at[1] - Math.sin(t) * (p + along) + Math.cos(t) * out]
      const W = wall(at(wide / 2, 0.06), at(-wide / 2, 0.06))
      k.block('plain', W, 0, wide, y, y + 0.2, 0, 0.2, '#4a3b30')
      for (let i = 0, n = work.whole ? 9 : 4; i < n; i++) bloom(...lifted(at((i / (n - 1) - 0.5) * wide * 0.9, 0.16 + random() * 0.08), y + 0.16 + random() * 0.06))
    }
    const lifted = ([u, v]: Spot, y: number) => [u, y, v] as const
    for (const [house, p, up] of [[row[1], -1.8, 2.9], [row[1], 0.3, 2.9], [row[1], 1.9, 2.9], [row[2], -1.9, 3.1], [row[2], 1.5, 3.1], [south[0], -2.5, 2.85], [south[0], 2.2, 2.85], [south[2], -1.5, 3.05], [south[2], 1.4, 3.05], [south[3], -1.7, 0.55]] as const) box(house, p, house.y + up, 1.05)
    for (const [u, v] of [[-8.25, 5.95], [-8.35, 4.7], [8.15, 1.6], [8.1, 0.3], [8.0, 6.7], [7.95, 8.0], [-7.45, -4.9]] as const) {
      const y = lie(u, v)
      turned(k, 'plain', u, v, [[0.13, y - 0.05], [0.19, y + 0.3], [0.21, y + 0.31], [0.21, y + 0.36], [0.17, y + 0.36], [0.15, y + 0.3]], '#9c5b3c', work.whole ? 10 : 6)
      for (let i = 0; i < (work.whole ? 6 : 2); i++) bloom(u + (random() - 0.5) * 0.26, y + 0.33 + random() * 0.16, v + (random() - 0.5) * 0.26)
    }
  })
  work.flowers(spots, 'flower', true)
}

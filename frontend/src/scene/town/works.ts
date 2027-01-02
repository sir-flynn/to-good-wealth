// What a town builds for itself as it grows. Those that stand on a plot are drawn as landmarks are; the rest are drawn along a line.
import type { Bag, Point } from './kit/bag'
import { boat, bridge } from './kit/boats'
import { COPPER, GILT, IRON, K, OPENING, PALE, STONE, WOOD, bulb, ink, plain } from './kit/inks'
import { arcade, column, dome, fourFaces, hall, pane, steps, tower } from './kit/masonry'
import { opening, pot, sidesOf, slab } from './kit/openings'
import { awning, sign } from './kit/shop'
import { barrel, bench, crates, flag, lampPost, people, person, pole, table } from './kit/things'
import { along, curtain, ribbon } from './kit/way'
import type { Site } from './landmarks'
import type { Plan, Work } from './plans/plan'

export interface Along extends Site { plan: Plan; work: Work }
type OnPlot = (bag: Bag, site: Site) => void
type OnLine = (bag: Bag, site: Along) => void

const lift = (plan: Plan, by: number) => (x: number, z: number) => plan.ground(x, z) + by
const STEEL = plain('#8d8494')

// ---------- on a plot, the front along z = 0
export const ON_PLOT: Record<string, OnPlot> = {
  'fish-market'(bag, { wide, deep, foot, r }) {
    const [half, back] = [wide / 2 - 0.3, Math.min(deep - 0.4, 6.4)]
    const roof = ink(K.slate, '#5f6b72')
    bag.as('walls', () => bag.box([-half, half], [-foot, 0.12], [-back, 0], STONE))
    for (const x of [-half + 0.3, -half / 2, 0, half / 2, half - 0.3]) for (const z of [-0.35, -back + 0.35]) column(bag, x, z, 0.1, 3.5, 0.16, plain('#3f6b80'))
    bag.box([-half, half], [0.1, 3.4], [-back, -back + 0.25], ink(K.boards, '#e6dcd8', 0.22, 1))
    hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: 3.5, wall: ink(K.boards, '#7fa3b0', 0.22, 1), roof, foot: -3.4, gable: 'side', pitch: 0.62 })
    bag.box([-half * 0.62, half * 0.62], [3.4 + back * 0.31, 4.4 + back * 0.31], [-back / 2 - 0.7, -back / 2 + 0.7], ink(K.plaster, '#efe4da'), 't')
    for (let i = 0; i < 4; i++) opening(bag, { long: half * 1.24, at: (s, y, out = 0) => [-half * 0.62 + s, y, -back / 2 + 0.7 + out] }, half * 1.24 * (i + 0.5) / 4, 3.55 + back * 0.31, 1.1, 0.75, OPENING.workshop, '#e6dcd8')
    bag.as('roof', () => bag.lathe(0, -back / 2, [[half * 0.7, 4.4 + back * 0.31], [half * 0.5, 5.3 + back * 0.31], [0, 5.5 + back * 0.31]], roof, 4, Math.PI / 4))
    sign(bag, { long: wide, at: (s, y, out = 0) => [-wide / 2 + s, y, out] }, wide / 2, 3.35, 4.8, 0.7, 'FISH MARKET', '#2f5a6f', 0.42)
    for (const x of [-half * 0.66, 0, half * 0.66]) {
      bag.box([x - 1.1, x + 1.1], [0.1, 0.9], [-2.1, -1.2], ink(K.boards, '#a58478', 0.3, 1))
      bag.quad([x - 1.05, 0.93, -1.2], [x + 1.05, 0.93, -1.2], [x + 1.05, 1.05, -2.1], [x - 1.05, 1.05, -2.1], ink(K.flowers, '#cfe0ea', x))
      bag.blob([x, 2.9, -1.7], [0.18, 0.2, 0.18], bulb(3.4), undefined, 0, 0)
      person(bag, x + 0.4, -2.7, '#efe4e2', 0)
    }
    crates(bag, half + 0.1, 0.8, r)
    people(bag, r, 3, (i) => [-half + 1.4 + i * 2.8, 0.9 + r() * 0.6, Math.PI])
    bag.glow(0, -0.4, 9, 1)
  },
  'customs-house'(bag, { wide, deep, foot, r }) {
    const [half, back] = [wide / 2 - 0.4, deep - 0.6]
    const wall = ink(K.stone, r.pick(['#dcbb8a', '#e0cbb4']))
    const { sides, top } = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: 9.4, wall, roof: ink(K.slate, '#5a5168'), foot, gable: 'hip', pitch: 0.55, info: [half * 2 / 5, 3, 7, OPENING.arched + 48] })
    for (const side of Object.values(sides)) for (const y of [3.1, 9.2]) slab(bag, side, -0.15, side.long + 0.15, y - 0.16, y + 0.16, 0, 0.26, PALE)
    // a porch of columns
    bag.box([-1.9, 1.9], [-foot, 0.5], [0, 1.5], STONE)
    steps(bag, -1.7, 1.7, 1.5, 0.5, STONE, 3)
    for (const x of [-1.6, -0.55, 0.55, 1.6]) column(bag, x, 1.2, 0.5, 6.3, 0.2)
    bag.box([-2, 2], [6.3, 6.9], [0, 1.6], PALE, '')
    bag.triangle([-2.1, 6.9, 1.6], [2.1, 6.9, 1.6], [0, 8.1, 1.6], ink(K.stone, '#e0cbb4'))
    for (const s of [-1, 1]) bag.quad(...((s > 0 ? [[2.2, 6.85, 1.75], [2.2, 6.85, 0], [0, 8.2, 0], [0, 8.2, 1.75]] : [[-2.2, 6.85, 0], [-2.2, 6.85, 1.75], [0, 8.2, 1.75], [0, 8.2, 0]]) as [Point, Point, Point, Point]), ink(K.slate, '#5a5168'))
    opening(bag, { long: 2, at: (s, y, out = 0) => [-1 + s, y + 0.5, out] }, 1, 0, 1.5, 3, OPENING.door, '#2f4a5f', 0.08)
    dome(bag, 0, -back / 2, 1.5, top - 0.9, COPPER, { drum: 1.7 })
    bag.glow(0, 2, 8, 1)
    lampPost(bag, 2.6, 0, 2, 2.8)
    lampPost(bag, -2.6, 0, 2, 2.8)
  },
  'domed-hall'(bag, { wide, deep, foot }) {
    const [half, back] = [wide / 2 - 0.5, deep - 1.6]
    const [wall, roof] = [ink(K.stone, '#e3c79a'), ink(K.tile, '#b86748')]
    bag.at(0, 0, -1.2, 0, () => {
      const { sides } = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: 7.6, wall, roof, foot, gable: 'hip', pitch: 0.3 })
      for (const side of Object.values(sides)) {
        for (const y of [0.9, 7.4]) slab(bag, side, -0.15, side.long + 0.15, y - 0.16, y + 0.18, 0, 0.3, PALE)
        const n = 5
        for (let i = 0; i < n; i++) if (side !== sides.front || i !== 2) opening(bag, side, (side.long * (i + 0.5)) / n, 1.7, 1.25, 4, OPENING.arched, '#e2d5d4', 0.07, i * 3 + side.long)
        if (bag.shows(0.7)) for (let i = 0; i <= n; i++) slab(bag, side, Math.max(0, (side.long * i) / n - 0.24), Math.min(side.long, (side.long * i) / n + 0.24), 0.9, 7.3, 0, 0.18, PALE)
      }
      // four small domes at the corners, and the great one
      for (const [x, z] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) dome(bag, x * (half - 1.3), z ? -back + 1.3 : -1.3, 1.05, 7.7, COPPER, { drum: 1.2 })
      dome(bag, 0, -back / 2, 4.2, 8.6, COPPER, { drum: 4, wall })
      for (let i = 0; i < 4; i++) column(bag, (i - 1.5) * 1.35, 1, 0.5, 5.8, 0.24)
      bag.box([-2.6, 2.6], [5.8, 6.4], [-0.1, 1.45], PALE, '')
      bag.triangle([-2.7, 6.4, 1.45], [2.7, 6.4, 1.45], [0, 8, 1.45], wall)
      for (const s of [-1, 1]) bag.quad(...((s > 0 ? [[2.8, 6.35, 1.6], [2.8, 6.35, -0.1], [0, 8.1, -0.1], [0, 8.1, 1.6]] : [[-2.8, 6.35, -0.1], [-2.8, 6.35, 1.6], [0, 8.1, 1.6], [0, 8.1, -0.1]]) as [Point, Point, Point, Point]), roof)
      bag.box([-2.7, 2.7], [-foot, 0.5], [0, 1.6], STONE)
      steps(bag, -2.4, 2.4, 1.6, 0.5, STONE, 3)
      opening(bag, sides.front, half, 0.5, 1.9, 4.2, OPENING.arched, '#7a5148', 0.09)
      bag.glow(0, 2, 10, 1)
      for (const x of [-half + 0.6, half - 0.6]) { lampPost(bag, x, 0, 1.3, 3); bag.glow(x, 1.4, 6, 0.8) }
    })
  },
  'pump-room'(bag, { wide, deep, foot }) {
    const [half, back] = [wide / 2 - 0.3, Math.min(6, deep - 0.4)]
    const wall = ink(K.stone, '#e0c4a4')
    const { sides } = hall(bag, { x0: -half * 0.55, x1: half * 0.55, z0: -back, z1: 0, high: 5.4, wall, roof: ink(K.slate, '#655a6c'), foot, gable: 'hip', pitch: 0.5 })
    for (const s of [-1, 1]) {
      const [a, b] = [Math.min(s * half * 0.55, s * half), Math.max(s * half * 0.55, s * half)]
      const wing = hall(bag, { x0: a, x1: b, z0: -back + 0.8, z1: -0.8, high: 3.5, wall, roof: ink(K.slate, '#655a6c'), foot, gable: 'side', pitch: 0.4 })
      for (let i = 0; i < 2; i++) opening(bag, wing.sides.front, ((b - a) * (i + 0.5)) / 2, 0.5, 1, 2.4, OPENING.arched, '#efe4e2')
      slab(bag, wing.sides.front, 0, b - a, 3.3, 3.55, 0, 0.2, PALE)
      pot(bag, s * (half - 0.4), 0.2, '#b86aa8', 1.3)
    }
    for (let i = 0; i < 3; i++) opening(bag, sides.front, half * 1.1 * (i + 0.5) / 3, 0.4, 1.35, 3.7, OPENING.arched, i === 1 ? '#7a5148' : '#efe4e2')
    for (let i = 0; i < 4; i++) column(bag, (i - 1.5) * half * 0.35, 0.75, 0.2, 4.6, 0.2)
    bag.box([-half * 0.6, half * 0.6], [4.6, 5.2], [0, 1.05], PALE, '')
    bag.box([-half * 0.6, half * 0.6], [-foot, 0.2], [0, 1.3], STONE)
    dome(bag, 0, -back / 2, 1.3, 6.1, COPPER, { drum: 1.1 })
    bag.glow(0, 1.4, 8, 1)
  },
  'palm-house'(bag, { wide, deep, foot }) {
    const glass = ink(K.glasshouse, '#efe4e2')
    const base = ink(K.brick, '#b98a72')
    const back = Math.min(deep, 8)
    const n = 8
    const vault = (x0: number, x1: number, q: number, y: number) => {
      const at = (i: number, x: number): Point => { const t = (Math.PI * i) / n; return [x, y + Math.sin(t) * q * 1.15, -back / 2 - Math.cos(t) * q] }
      for (let i = 0; i < n; i++) {
        bag.quad(at(i + 1, x0), at(i + 1, x1), at(i, x1), at(i, x0), glass, [[0, i * 1.2 + 1.2], [x1 - x0, i * 1.2 + 1.2], [x1 - x0, i * 1.2], [0, i * 1.2]])
        for (const x of [x0, x1]) bag.triangle([x, y, -back / 2], at(i, x), at(i + 1, x), glass)
      }
      bag.shade(x0, x1, -back / 2 - q * 0.8, -back / 2 + q * 0.8, y + q * 0.9)
    }
    const [half, mid] = [wide / 2, 4.6]
    bag.as('walls', () => { bag.box([-half, half], [-foot, 1.1], [-back / 2 - 2.8, -back / 2 + 2.8], base, 'b'); bag.box([-mid, mid], [-foot, 1.1], [-back / 2 - 3.9, -back / 2 + 3.9], base, 'b') })
    bag.as('roof', () => {
      vault(-half, -mid, 2.7, 1.1)
      vault(mid, half, 2.7, 1.1)
      bag.box([-mid, mid], [1.1, 3.6], [-back / 2 - 3.8, -back / 2 + 3.8], glass, 'tb')
      vault(-mid, mid, 3.8, 3.6)
      bag.lathe(0, -back / 2, [[1.6, 7.6], [1.6, 9]], glass, 12)
      bag.lathe(0, -back / 2, [[1.75, 9], [1.3, 9.9], [0.5, 10.6], [0.08, 11], [0.05, 12.4], [0, 12.4]], PALE, 12)
    })
    for (const s of [-1, 1]) for (const z of [-back / 2 - 3.8, -back / 2 + 3.8]) bag.lathe(s * mid, z, [[0.18, 1], [0.18, 4], [0.3, 4.1], [0, 4.8]], PALE, 6)
    bag.box([-mid - 0.1, mid + 0.1], [3.5, 3.75], [-back / 2 - 3.95, -back / 2 + 3.95], PALE, '')
    pane(bag, (u, v) => [u, 0.05 + v, -back / 2 + 3.95], 1.8, 3, OPENING.arched, '#efe4e2', 3)
    bag.glow(0, -back / 2, 15, 1)
    pole(bag, 0, 10.4, -back / 2, 2.1)
    flag(bag, 0, 12.4, -back / 2, '#efe4e2', 1.6, 0.9)
  },
  'net-lofts'(bag, { wide, deep, foot, r }) {
    const n = Math.max(3, Math.floor(wide / 3.2))
    for (let i = 0; i < n; i++) {
      const w = r.between(2.3, 2.8)
      const x = -wide / 2 + (wide * (i + 0.5)) / n
      const high = r.between(4.6, 7)
      const wood = ink(K.boards, r.pick(['#4a3a48', '#54424e', '#453a4c']), 0.26, 1)
      hall(bag, { x0: x - w / 2, x1: x + w / 2, z0: -Math.min(3.4, deep), z1: 0, high, wall: wood, roof: ink(K.slate, '#6a5a70'), foot, pitch: 1.1, over: 0.25 })
      pane(bag, (u, v) => [x + u, v, 0.07], 1.1, 2.1, OPENING.plainDoor, r.pick(['#3f6b80', '#a6483e', '#d9a058']), i)
      for (let y = 2.6; y < high - 0.6; y += 2) pane(bag, (u, v) => [x + u, y + v, 0.07], 0.9, 1.1, OPENING.small, '#efe4e2', i + y)
    }
    barrel(bag, wide / 2 - 0.2, 1)
    crates(bag, -wide / 2 + 0.6, 1, r)
    bag.glow(0, 1.4, 6, 0.7)
  },
  'boat-hall'(bag, { wide, deep, foot, r }) {
    const [half, back] = [wide / 2 - 0.3, deep - 0.2]
    const wall = ink(K.boards, '#b3584a', 0.24, 1)
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-half, -0.06] : [0.06, half]
      const { top } = hall(bag, { x0: a, x1: b, z0: -back, z1: 0, high: 4.2, wall: s < 0 ? wall : ink(K.boards, '#5d8296', 0.24, 1), roof: ink(K.slate, '#5a5168'), foot, pitch: 0.95 })
      const middle = (a + b) / 2
      pane(bag, (u, v) => [middle + u, v, 0.07], (b - a) * 0.72, 3.4, OPENING.workshop, '#efe4e2', s + 4)
      pane(bag, (u, v) => [middle + u, 4.7 + v, 0.07], 1, 1, OPENING.round, '#efe4e2', s + 9)
      bag.rod([middle, top - 0.4, 0], [middle, top - 0.4, 1.2], 0.1, 0.08, IRON)
    }
    bag.at(half * 0.45, 0.5, 3.2, 0.5, () => boat(bag, 'row', '#d9a058', 1, 0))
    crates(bag, -half + 1, 1.2, r)
    bag.glow(0, 1.6, 9, 1)
  },
  'covered-market'(bag, { wide, deep, foot, r }) {
    const [half, back] = [wide / 2 - 0.3, Math.min(deep, 8.4) - 0.3]
    const wall = ink(K.brick, '#b57f6c')
    bag.as('walls', () => bag.box([-half, half], [-foot, 0.14], [-back, 0], STONE))
    const sides = sidesOf(-half, half, -back, 0)
    const n = Math.round((half * 2) / 3)
    bag.as('walls', () => { for (const side of Object.values(sides)) arcade(bag, side, side.long > 9 ? n : 3, 4, wall, ink(K.stone, '#cbbab6'), 0.5) })
    for (const side of Object.values(sides)) slab(bag, side, -0.1, side.long + 0.1, 3.9, 4.15, 0, 0.2, PALE)
    const roof = ink(K.slate, '#5f6b62')
    hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: 4.1, wall, roof, foot: -4, gable: 'hip', pitch: 0.45 })
    // a raised middle with glass sides, so that the stalls have daylight
    const y = 4.1 + back * 0.17
    bag.box([-half * 0.6, half * 0.6], [y, y + 1.5], [-back * 0.68, -back * 0.32], ink(K.glasshouse, '#efe4e2'), 'tb')
    hall(bag, { x0: -half * 0.6, x1: half * 0.6, z0: -back * 0.68, z1: -back * 0.32, high: y + 1.5, wall, roof, foot: -(y + 1.4), gable: 'hip', pitch: 0.7 })
    for (let i = 0; i < n; i++) {
      const x = -half + ((i + 0.5) * half * 2) / n
      bag.box([x - 0.9, x + 0.9], [0.14, 0.9], [-1.6, -0.9], ink(K.boards, '#a58478', 0.3, 1))
      bag.quad([x - 0.85, 0.93, -0.9], [x + 0.85, 0.93, -0.9], [x + 0.85, 1.2, -1.6], [x - 0.85, 1.2, -1.6], ink(K.flowers, r.pick(['#d3435a', '#e7a04f', '#b9c46a', '#e9dfe6']), i))
      bag.blob([x, 2.8, -1.4], [0.17, 0.2, 0.17], bulb(3.4), undefined, 0, 0)
      if (i % 2) awning(bag, sides.front, x + half - 1.15, x + half + 1.15, 3, r.pick(['#b8483c', '#4f7a63', '#d9a058', '#5f7a9a']), 1.1)
    }
    people(bag, r, 4, (i) => [-half + 1 + i * 2.6, 1.6 + r() * 0.8])
    bag.glow(0, -back / 2, 12, 1)
    bag.glow(0, 1, 7, 0.6)
  },
  'corn-exchange'(bag, { wide, deep, foot }) {
    const [half, back] = [wide / 2 - 0.3, deep - 0.4]
    const [wall, pale] = [ink(K.brick, '#c0937a'), ink(K.stone, '#e3d0bc')]
    const { sides, top } = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: 7.4, wall, roof: ink(K.slate, '#5a5168'), foot, pitch: 0.55 })
    for (let i = 0; i < 3; i++) opening(bag, sides.front, (half * 2 * (i + 0.5)) / 3, i === 1 ? 0.05 : 1, i === 1 ? 1.7 : 1.4, i === 1 ? 3.6 : 3.4, OPENING.arched, i === 1 ? '#5d4a38' : '#efe4e2')
    for (let i = 0; i < 4; i++) slab(bag, sides.front, (half * 2 * i) / 3 - (i ? 0.3 : 0) + (i === 3 ? 0 : 0), (half * 2 * i) / 3 + (i === 3 ? 0 : 0.3), 0, 6.4, 0, 0.3, pale)
    slab(bag, sides.front, -0.1, half * 2 + 0.1, 6.3, 7, 0, 0.4, pale)
    sign(bag, sides.front, half, 6.36, Math.min(6, half * 1.7), 0.56, 'CORN EXCHANGE', '#8a5a3c', 0.42)
    for (const side of [sides.left, sides.right]) for (let i = 0; i < 2; i++) opening(bag, side, (side.long * (i + 0.5)) / 2, 1.2, 1.3, 3.4, OPENING.arched, '#efe4e2')
    pane(bag, (u, v) => [u, 7.5 + v, 0.08], 1.3, 1.3, OPENING.round, '#efe4e2', 4)
    // a gilt wheatsheaf at the top
    bag.lathe(0, 0, [[0.14, top], [0.1, top + 0.6], [0.45, top + 1.4], [0, top + 1.5]], GILT, 7)
    bag.at(0, 0, -back / 2, 0, () => { bag.lathe(0, 0, [[1.3, top - 0.9], [1.3, top + 0.6]], ink(K.glasshouse, '#efe4e2'), 8); bag.as('roof', () => bag.lathe(0, 0, [[1.6, top + 0.6], [1, top + 1.4], [0.1, top + 2.1], [0, top + 2.9]], COPPER, 8)) })
    bag.glow(0, 1.5, 7, 1)
  },
  guildhall(bag, { wide, deep, foot, r }) {
    const [half, back] = [wide / 2 - 0.4, deep - 1.2]
    const [wall, stone, roof] = [ink(K.brick, r.pick(['#a87567', '#b57f6c'])), ink(K.stone, '#dcc8b4'), ink(K.slate, '#5a5168')]
    const sides = sidesOf(-half, half, -back, 0)
    const G = 4.6
    bag.as('walls', () => {
      bag.box([-half, half], [-foot, 0.25], [-back, 0], stone, 'b')
      arcade(bag, sides.front, 5, G, wall, stone, 1)
      for (const side of [sides.left, sides.right, sides.back]) bag.quad(side.at(0, 0), side.at(side.long, 0), side.at(side.long, G), side.at(0, G), wall)
      bag.quad([-half, 0.3, -1.4], [half, 0.3, -1.4], [half, G, -1.4], [-half, G, -1.4], ink(K.plaster, '#ead9c4'))
      bag.quad([-half, G - 0.05, -1.4], [half, G - 0.05, -1.4], [half, G - 0.05, 0], [-half, G - 0.05, 0], ink(K.plaster, '#c9ad93'))
    })
    for (let i = 0; i < 5; i++) { const x = -half + ((i + 0.5) * half * 2) / 5; opening(bag, { long: half * 2, at: (s, y, out = 0) => [-half + s, y, -1.4 + out] }, x + half, i === 2 ? 0.25 : 1.1, 1.3, i === 2 ? 2.9 : 2.2, i === 2 ? OPENING.door : OPENING.casement, i === 2 ? '#7a3f3c' : '#efe4e2'); bag.blob([x, G - 0.7, -0.7], [0.18, 0.2, 0.18], bulb(3.4), undefined, 0, 0) }
    hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: 10.4, wall, roof, foot: -G, gable: 'side', pitch: 0.85, info: [(half * 2) / 7, 2.9, 11, OPENING.arched + 32] })
    for (const side of Object.values(sides)) for (const y of [G, 10.3]) slab(bag, side, -0.12, side.long + 0.12, y - 0.16, y + 0.16, 0, 0.26, PALE)
    // stepped gables front the roof on either hand
    for (const x of [-half * 0.62, half * 0.62]) for (let i = 0; i < 4; i++) bag.box([x - 1.7 * (1 - i / 4), x + 1.7 * (1 - i / 4)], [10.3 + i * 0.95, 11.25 + i * 0.95], [-0.5, 0.05], i % 2 ? stone : wall)
    for (const x of [-half * 0.62, half * 0.62]) pane(bag, (u, v) => [x + u, 10.7 + v, 0.09], 1, 1.7, OPENING.arched, '#efe4e2', x + 9)
    for (const x of [-half, half]) bag.lathe(x, 0, [[0.55, G], [0.55, 11.4], [0.75, 11.6], [0.05, 14.4]], stone, 8)
    tower(bag, 0, -1.9, 1.85, 24, wall, { cap: COPPER, capKind: 'crown', foot: -G })
    bag.glow(0, 1, 11, 1)
  },
}

/** A tram on its rails, with its lamps lit and people in it. */
function tram(bag: Bag, hex: string, long = 6.4) {
  const [body, cream] = [plain(hex), plain('#efe0cd')]
  bag.shade(-1.1, 1.1, -long / 2, long / 2, 3)
  bag.box([-1.05, 1.05], [0.4, 1.35], [-long / 2, long / 2], body)
  bag.box([-1.05, 1.05], [2.35, 2.7], [-long / 2, long / 2], cream)
  bag.box([-1.2, 1.2], [2.7, 2.85], [-long / 2 - 0.2, long / 2 + 0.2], plain('#5a4152'), '')
  bag.box([-0.6, 0.6], [2.85, 3.15], [-long * 0.36, long * 0.36], cream)
  const lit = (a: Point, b: Point, c: Point, d: Point, wide: number, id: number) => bag.quad(a, b, c, d, ink(K.window, '#5a4152', wide, 1, id, OPENING.cafe), [[0, 0], [1, 0], [1, 1], [0, 1]])
  for (const s of [-1, 1]) {
    lit([s * 1.04, 1.35, s * long / 2], [s * 1.04, 1.35, -s * long / 2], [s * 1.04, 2.35, -s * long / 2], [s * 1.04, 2.35, s * long / 2], long, s + 3)
    lit([-s * 1.05, 1.35, s * long / 2], [s * 1.05, 1.35, s * long / 2], [s * 1.05, 2.35, s * long / 2], [-s * 1.05, 2.35, s * long / 2], 2.1, s + 6)
    bag.blob([0, 0.9, s * (long / 2 + 0.03)], [0.16, 0.16, 0.08], bulb(4), undefined, 0, 0)
    for (const x of [-0.8, 0.8]) bag.rod([x - 0.1, 0.3, s * long * 0.28], [x + 0.1, 0.3, s * long * 0.28], 0.32, 0.32, plain('#2a2033'), 8)
  }
  bag.rod([0, 3.1, 0], [0, 4.3, -1.2], 0.04, 0.03, IRON, 3)
  bag.glow(0, 0, 4.6, 0.5)
}
const tramway: OnLine = (bag, { plan, work, r }) => {
  const way = along(work.line)
  for (const off of [-0.72, 0.72]) ribbon(bag, work.line, off - 0.07, off + 0.07, lift(plan, 0.09), STEEL, 2.4)
  const s = way.long * r.between(0.3, 0.42)
  const at = way.point(s)
  bag.at(at.x, plan.ground(at.x, at.z) + 0.06, at.z, at.turn, () => tram(bag, r.pick(['#a6483e', '#3f6b63', '#46617f', '#b8863c'])))
  // a shelter where people wait, on whichever side is nearer the water
  const stop = way.point(way.long * 0.62)
  const front = way.point(way.long * 0.62, 2.7)
  const off = front.z > stop.z ? 2.9 : -2.9
  const spot = way.point(way.long * 0.62, off)
  bag.at(spot.x, plan.ground(spot.x, spot.z), spot.z, Math.atan2(stop.x - spot.x, stop.z - spot.z), () => {
    // glass at the back and at both ends, so that its roof is seen to stand on something from any distance
    const glass = ink(K.glasshouse, '#5f8a7c')
    bag.quad([-1.7, 0, -0.62], [1.7, 0, -0.62], [1.7, 2.6, -0.62], [-1.7, 2.6, -0.62], glass)
    for (const x of [-1.7, 1.7]) { bag.quad([x, 0, 0.3], [x, 0, -0.62], [x, 2.6, -0.62], [x, 2.6, 0.3], glass); bag.rod([x, 0, 0.3], [x, 2.6, 0.3], 0.12, 0.12, IRON) }
    bag.box([-1.9, 1.9], [2.6, 2.74], [-0.9, 0.7], plain('#5f8a7c'), '')
    bag.box([-1.6, 1.6], [2.3, 2.62], [-0.5, -0.4], bulb(1.2, '#ffcf94'), '')
    bench(bag, 0, -0.35, 0, 2.4)
    person(bag, 0.6, 0.35, '#c98a6a', 0.4)
    person(bag, -0.7, 0.2, '#7a8fa8', -0.3)
    bag.glow(0, 0.4, 4.4, 0.8)
  })
}

// ---------- along a line, in the town's own metres
export const ON_LINE: Record<string, OnLine> = {
  'quay-tram': tramway, 'garden-tram': tramway, 'tram-loop': tramway,
  'harbour-arch'(bag, { work, colour }) {
    const [a, b] = [work.line[0], work.line[work.line.length - 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const stone = ink(K.stone, '#cdb39a')
    bag.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
      const half = long / 2
      const n = bag.least > 0.6 ? 8 : 18
      const [span, deep] = [half - 1, 1.5]
      const at = (t: number, grow: number): Point => [-Math.cos(t) * (span + grow), 2.2 + Math.sin(t) * (12.4 + grow), 0]
      for (let i = 0; i < n; i++) {
        const [t, u] = [(Math.PI * i) / n, (Math.PI * (i + 1)) / n]
        const [p, q, v, w] = [at(t, 0), at(u, 0), at(u, 1.9), at(t, 1.9)]
        const face = (z: number, [x, y]: Point): Point => [x, y, z]
        bag.quad(face(deep, p), face(deep, q), face(deep, v), face(deep, w), stone)
        bag.quad(face(-deep, q), face(-deep, p), face(-deep, w), face(-deep, v), stone)
        bag.quad(face(-deep, p), face(-deep, q), face(deep, q), face(deep, p), stone)
        bag.quad(face(deep, w), face(deep, v), face(-deep, v), face(-deep, w), PALE)
        if (i % 2 && i !== Math.floor(n / 2)) bag.blob([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.1, 0], [0.22, 0.22, 0.22], bulb(3.4), undefined, 0, 0)
      }
      for (const s of [-1, 1]) {
        bag.at(s * half, 0, 0, 0, () => {
          bag.box([-1.7, 1.7], [-1.5, 6.2], [-2, 2], stone, 'b')
          bag.box([-1.95, 1.95], [6.1, 6.5], [-2.25, 2.25], PALE, '')
          fourFaces(1.72, (p, i) => { pane(bag, (u, v) => p(u, 3 + v, i % 2 ? 0.05 : 0.34), 1, 2, OPENING.arched, '#e2d5d4', i + s) })
          dome(bag, 0, 0, 1.3, 6.5, COPPER, { drum: 0.7 })
        })
      }
      // the light in the middle of the arch
      bag.lathe(0, 0, [[1.5, 15.8], [1.3, 17.6], [1.7, 17.8]], stone, 8)
      bag.lathe(0, 0, [[1, 17.8], [1, 19.6]], bulb(5), 10)
      bag.as('roof', () => bag.lathe(0, 0, [[1.4, 19.6], [0.9, 20.6], [0.1, 21.3], [0.05, 23], [0, 23]], COPPER, 10))
      pole(bag, 0, 20.4, 0, 2.7)
      flag(bag, 0, 23, 0, colour, 2.4, 1.4)
      bag.shade(-half, half, -deep, deep, 9)
      bag.glow(0, 1, 13, 0.9)
    })
  },
  'stair-and-terrace'(bag, { plan, work }) {
    const way = along(work.line)
    const stone = ink(K.stone, '#cbb8a6')
    let s = 0
    while (s < way.long - 0.4) {
      const p = way.point(s)
      const next = way.point(Math.min(way.long, s + 0.9))
      const y = Math.max(plan.ground(p.x, p.z), plan.ground(next.x, next.z)) + 0.14
      bag.at(p.x, y, p.z, p.turn, () => bag.box([-work.wide / 2, work.wide / 2], [-1.2, 0], [0, 0.95], stone))
      s += bag.least > 0.6 ? 1.8 : 0.9
    }
    // lamps at the landings, and pots all the way up
    for (let t = 1.5, i = 0; t < way.long; t += 6, i++) for (const off of [-1, 1]) {
      const p = way.point(t, off * (work.wide / 2 + 0.35))
      const y = plan.ground(p.x, p.z)
      if (i % 2) bag.at(p.x, y, p.z, 0, () => pot(bag, 0, 0, ['#d3435a', '#e7a04f'][i % 4 > 1 ? 1 : 0], 1.1))
      else { lampPost(bag, p.x, y, p.z, 3); bag.glow(p.x, p.z, 5, 0.75) }
    }
  },
  funicular(bag, { plan, work, colour }) {
    const [a, b] = [work.line[0], work.line[work.line.length - 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [ya, yb] = [plan.ground(...a) + 0.3, plan.ground(...b) + 0.5]
    const turn = Math.atan2(b[0] - a[0], b[1] - a[1])
    // it runs on a low ramp of its own, higher than the ground it crosses
    let over = 0
    for (let t = 0; t <= 1; t += 0.05) over = Math.max(over, plan.ground(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) + 0.35 - (ya + (yb - ya) * t))
    const at = (t: number) => ya + over + (yb - ya) * t
    bag.at(a[0], 0, a[1], turn, () => {
      const [stone, half] = [ink(K.stone, '#a5949e'), work.wide / 2]
      bag.quad([-half, at(0), 0], [half, at(0), 0], [half, at(1), long], [-half, at(1), long], ink(K.paving, '#8d7e86'))
      for (const s of [-1, 1]) bag.quad(...((s > 0 ? [[half, at(1) - 5, long], [half, at(0) - 3, 0], [half, at(0), 0], [half, at(1), long]] : [[-half, at(0) - 3, 0], [-half, at(1) - 5, long], [-half, at(1), long], [-half, at(0), 0]]) as [Point, Point, Point, Point]), stone)
      for (const x of [-1.2, -0.35, 0.35, 1.2]) bag.rod([x, at(0) + 0.08, 0], [x, at(1) + 0.08, long], 0.06, 0.06, STEEL, 3)
      for (const [x, t, hex] of [[-0.78, 0.3, colour], [0.78, 0.7, '#efe0cd']] as const) bag.at(x, at(t) + 0.1, long * t, 0, () => {
        bag.box([-0.62, 0.62], [0.1, 1], [-1.6, 1.6], plain(hex))
        bag.box([-0.62, 0.62], [1, 1.9], [-1.6, 1.6], bulb(1.1, '#ffcf94'))
        for (const z of [-1.55, -0.55, 0.55, 1.55]) bag.box([-0.65, 0.65], [1, 1.9], [z - 0.07, z + 0.07], plain('#5a4152'))
        bag.box([-0.72, 0.72], [1.9, 2.05], [-1.75, 1.75], plain('#5a4152'), '')
        bag.glow(0, 0, 3.4, 0.6)
      })
      for (const [z, y, dir] of [[-1.6, at(0), 1], [long + 1.6, at(1), -1]] as const) bag.at(0, y, z, dir > 0 ? Math.PI : 0, () => {
        const { sides } = hall(bag, { x0: -half - 0.4, x1: half + 0.4, z0: -1.4, z1: 1.4, high: 3.2, wall: ink(K.plaster, '#ecc68a'), roof: ink(K.tile, '#b86748'), foot: 3, pitch: 0.6 })
        opening(bag, sides.front, sides.front.long / 2, 0.05, 1.6, 2.5, OPENING.arched, '#4f6b58')
        opening(bag, sides.back, sides.back.long / 2, 0.05, 2.2, 2.5, OPENING.arched, '#4f6b58')
        bag.glow(0, 2.2, 5, 0.9)
      })
    })
  },
  'second-bridge'(bag, { work, plan }) {
    const [a, b] = [work.line[0], work.line[work.line.length - 1]]
    const high = Math.max(plan.ground(...a), plan.ground(...b)) + 0.05
    const stone = ink(K.stone, '#d8bfa4')
    bridge(bag, a, b, { wide: work.wide, high, rise: 1.7, stone })
    // a covered bridge: small shops on its back, a lantern roof over the middle
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    bag.at((a[0] + b[0]) / 2, high + 1.6, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), () => {
      const half = work.wide / 2 - 0.1
      const reach = Math.min(3.4, long * 0.26)
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) column(bag, s * half, -reach + (i * reach * 2) / 3, 0, 3, 0.14)
      hall(bag, { x0: -half - 0.1, x1: half + 0.1, z0: -reach, z1: reach, high: 3, wall: stone, roof: ink(K.tile, '#a95a42'), foot: -2.8, pitch: 0.7 })
      bag.blob([0, 2.5, 0], [0.24, 0.26, 0.24], bulb(3.4), undefined, 0, 0)
      person(bag, half * 0.4, reach * 0.3, '#b07a94', 1.5)
      bag.glow(0, 0, 7, 0.9)
    })
  },
  'arcaded-front'(bag, { plan, work }) {
    const way = along(work.line)
    const n = Math.max(3, Math.round(way.long / 3.2))
    const [stone, top] = [ink(K.stone, '#e0c9ae'), 3.7]
    for (let i = 0; i < n; i++) {
      const [p, q] = [way.point((way.long * i) / n), way.point((way.long * (i + 1)) / n)]
      const long = Math.hypot(q.x - p.x, q.z - p.z)
      // it faces the water, which is towards the board
      const [a, b] = p.x < q.x ? [p, q] : [q, p]
      const y = plan.ground((a.x + b.x) / 2, (a.z + b.z) / 2)
      bag.at(a.x, y, a.z, Math.atan2(-(b.z - a.z), b.x - a.x), () => {
        const side = { long, at: (s: number, v: number, out = 0): Point => [s, v, out] }
        arcade(bag, side, 1, top, stone, PALE, 0.5)
        bag.quad([0, top, 0.25], [long, top, 0.25], [long, top + 0.55, -work.wide], [0, top + 0.55, -work.wide], ink(K.tile, '#b86748'))
        slab(bag, side, 0, long, top - 0.1, top + 0.16, 0, 0.28, PALE)
        bag.blob([long / 2, top - 1, -0.9], [0.17, 0.2, 0.17], bulb(3.4), undefined, 0, 0)
        bag.glow(long / 2, 0.2, 4.6, 0.75)
        if (i % 3 === 1) table(bag, long / 2, -1.2, plain('#a6483e'))
      })
    }
  },
  galleria(bag, { work, plan }) {
    const [a, b] = [work.line[0], work.line[work.line.length - 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const y = Math.max(plan.ground(a[0] + work.wide / 2, a[1]), plan.ground(a[0] - work.wide / 2, a[1]), 1.2)
    bag.at(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), () => {
      const [half, spring] = [work.wide / 2, 6]
      const [glass, stone] = [ink(K.glasshouse, '#efe4e2'), ink(K.stone, '#e3cdb2')]
      const n = 10
      const at = (i: number, z: number, more = 0): Point => { const t = (Math.PI * i) / n; return [-Math.cos(t) * (half - 0.3 + more), spring + Math.sin(t) * (half * 0.86 + more), z] }
      bag.as('roof', () => { for (let i = 0; i < n; i++) bag.quad(at(i, 0), at(i, long), at(i + 1, long), at(i + 1, 0), glass, [[0, i * 1.6], [long, i * 1.6], [long, i * 1.6 + 1.6], [0, i * 1.6 + 1.6]]) })
      const ribs = Math.max(2, Math.round(long / 4))
      for (let k = 0; k <= ribs; k++) for (let i = 0; i < n; i++) bag.rod(at(i, (long * k) / ribs, 0.06), at(i + 1, (long * k) / ribs, 0.06), 0.16, 0.16, PALE, 4)
      for (const s of [-1, 1]) for (let k = 0; k <= ribs; k++) column(bag, s * (half - 0.3), (long * k) / ribs, -0.4, spring, 0.26)
      for (const s of [-1, 1]) bag.box([Math.min(s * (half - 0.65), s * (half + 0.05)), Math.max(s * (half - 0.65), s * (half + 0.05))], [spring - 0.35, spring + 0.1], [-0.3, long + 0.3], PALE, '')
      // a front of stone at either end, with a great round arch
      for (const [z, out] of [[0, -1], [long, 1]]) for (let i = 0; i < n; i++) {
        const [p, q, v, w] = [at(i, z + out * 0.35), at(i + 1, z + out * 0.35), at(i + 1, z + out * 0.35, 1.3), at(i, z + out * 0.35, 1.3)]
        if (out > 0) bag.quad(p, q, v, w, stone)
        else bag.quad(q, p, w, v, stone)
        bag.quad(w, v, [v[0], v[1], z - out * 0.4], [w[0], w[1], z - out * 0.4], PALE)
      }
      bag.at(0, 0, long / 2, 0, () => { bag.lathe(0, 0, [[1.7, spring + half * 0.8], [1.7, spring + half * 0.8 + 1.6]], glass, 10); bag.as('roof', () => bag.lathe(0, 0, [[1.9, spring + half * 0.8 + 1.6], [1.4, spring + half * 0.8 + 2.6], [0.1, spring + half * 0.8 + 3.4], [0, spring + half * 0.8 + 4.6]], COPPER, 10)) })
      bag.shade(-half * 0.7, half * 0.7, 0, long, spring + 2.4)
      for (let k = 0; k < ribs; k++) { bag.blob([0, spring + 2.2, (long * (k + 0.5)) / ribs], [0.3, 0.3, 0.3], bulb(3.6), undefined, 0, 0); bag.glow(0, (long * (k + 0.5)) / ribs, 9, 0.9) }
    })
  },
  crescent(bag, { plan, work }) {
    // a colonnade along the front of the curve, with a walk on its roof
    const way = along(work.line)
    const n = Math.max(6, Math.round(way.long / 3.1))
    const spots = Array.from({ length: n + 1 }, (_, i) => way.point((way.long * i) / n))
    const y = Math.max(...spots.map(({ x, z }) => plan.ground(x, z)))
    spots.forEach((p, i) => {
      const base = plan.ground(p.x, p.z)
      column(bag, p.x, p.z, base, y + 3.1, 0.17)
      if (i % 4 === 1) bag.at(p.x, base, p.z, 0, () => bag.glow(0, 0, 4.6, 0.8))
      if (i % 4 === 1) bag.blob([p.x, y + 2.7, p.z], [0.16, 0.2, 0.16], bulb(3.4), undefined, 0, 0)
    })
    const level = () => y
    ribbon(bag, work.line, -0.55, 0.55, () => y + 3.4, ink(K.paving, '#cbbab6'))
    for (const off of [-0.55, 0.55]) curtain(bag, work.line, off, 3.05, 3.45, level, PALE)
    curtain(bag, work.line, 0, 3.45, 4.2, level, ink(K.plain, '#efe4e2'))
  },
  slipway(bag, { plan, work, r }) {
    const [a, b] = [work.line[0], work.line[work.line.length - 1]]
    const [long, y] = [Math.hypot(b[0] - a[0], b[1] - a[1]), plan.ground(...a) + 0.12]
    bag.at(a[0], 0, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), () => {
      const half = work.wide / 2
      bag.quad([half, y, 0], [-half, y, 0], [-half, -0.7, long], [half, -0.7, long], ink(K.boards, '#a58478', 0.4, 1))
      for (const s of [-1, 1]) { bag.rod([s * half, y + 0.05, 0], [s * half, -0.6, long], 0.17, 0.17, plain('#6d5460'), 4); bag.rod([s * 0.5, y + 0.1, 0], [s * 0.5, -0.55, long], 0.07, 0.07, STEEL, 3) }
      const t = 0.28
      bag.at(0, y + (-0.7 - y) * t + 0.75, long * t, 0, () => { boat(bag, 'fishing', r.pick(['#3f6b80', '#a6483e', '#4f7a63']), 2, 0); for (const z of [-2.4, 1.8]) bag.box([-1.4, 1.4], [-1, -0.5], [z - 0.2, z + 0.2], WOOD) })
      lampPost(bag, half + 0.6, y - 0.1, 0.4, 3)
      bag.glow(half + 0.4, 0.6, 6, 0.85)
      barrel(bag, -half - 0.7, 0.6, '#8a5a48', y - 0.1)
    })
  },
  'sea-wall'(bag, { plan, work }) {
    const stone = ink(K.stone, '#a99aa2')
    const high = lift(plan, 0)
    for (const off of [-0.45, 0.45]) curtain(bag, work.line, off, -0.8, 1, high, stone)
    ribbon(bag, work.line, -0.55, 0.55, lift(plan, 1), PALE)
    const way = along(work.line)
    for (let s = 3; s < way.long; s += 9) { const p = way.point(s); lampPost(bag, p.x, high(p.x, p.z) + 1, p.z, 2.4); bag.glow(p.x, p.z, 5.4, 0.8) }
    for (let s = 7; s < way.long; s += 13) { const p = way.point(s, 1.4); bag.at(p.x, high(p.x, p.z), p.z, 0, () => person(bag, 0, 0, '#c98a6a', 0.3)) }
  },
  'lifeboat-pier'(bag, { work, colour, plan }) {
    const [a, b] = [work.line[0], work.line[work.line.length - 1]]
    const [long, y, half] = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.max(work.high, plan.ground(...a) + 0.1), work.wide / 2]
    bag.at(a[0], 0, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), () => {
      bag.box([-half, half], [y - 0.25, y], [-0.5, long], ink(K.boards, '#b39484', 0.35, 1), 'b')
      const end = 6.4
      bag.box([-end / 2 - 0.8, end / 2 + 0.8], [y - 0.25, y + 0.01], [long - end, long + 1.2], ink(K.boards, '#b39484', 0.35), 'b')
      for (let z = 3; z < long; z += 4) for (const s of [-1, 1]) { bag.rod([s * half * 0.9, -1.6, z], [s * half * 0.9, y, z], 0.14, 0.14, IRON, 5); if (bag.shows(0.5)) bag.rod([-s * half * 0.9, 0, z], [s * half * 0.9, y - 0.2, z], 0.06, 0.06, IRON, 3) }
      for (const s of [-1, 1]) {
        for (const h of [0.55, 1]) bag.box([Math.min(s * half, s * half - 0.05 * s), Math.max(s * half, s * half - 0.05 * s)], [y + h - 0.05, y + h], [0, long - end], PALE, '')
        for (let z = 0.4, i = 0; z < long - end; z += 2, i++) { bag.box([s * half - 0.05, s * half + 0.05], [y, y + 1.05], [z - 0.05, z + 0.05], PALE); if (i % 4 === (s > 0 ? 1 : 3)) lampPost(bag, s * (half - 0.2), y, z, 2.8) }
      }
      for (let z = 3; z < long - end; z += 8) bag.glow(0, z, 5, 0.8)
      // the pavilion, with the lifeboat's own door on the seaward side
      bag.at(0, y, long - end / 2, 0, () => {
        const w = end / 2
        const { sides } = hall(bag, { x0: -w, x1: w, z0: -w, z1: w, high: 4, wall: ink(K.boards, '#efe4e2', 0.24, 1), roof: ink(K.slate, '#6d8a94'), foot: 0.2, gable: 'hip', pitch: 0.55, info: [end / 3, 4, 5, OPENING.arched + 16] })
        opening(bag, sides.back, w, 0.02, 1.4, 2.6, OPENING.door, colour, 0.09)
        opening(bag, sides.front, w, 0.02, 3, 3, OPENING.workshop, '#3f6b80', 0.09)
        for (const s of [-1, 1]) for (const z of [-w, w]) bag.lathe(s * w, z, [[0.7, 0], [0.7, 4.6], [0.95, 4.7], [0.55, 5.7], [0.06, 6.4], [0, 7.2]], s * z > 0 ? plain('#efe4e2') : COPPER, 10)
        dome(bag, 0, 0, 1.7, 4.9, COPPER, { drum: 0.9 })
        pole(bag, 0, 7.6, 0, 2.9)
        flag(bag, 0, 10.4, 0, colour, 2, 1.2)
        bag.glow(0, 0, 9, 1)
      })
      person(bag, 0.8, long * 0.45, '#7a8fa8', 1.2, y)
      person(bag, -0.6, long * 0.3, '#c98a6a', -1, y)
    })
  },
}

import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import { shapeOf, type Shape, values } from '../../kit/shape'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { type Crown, grove } from './groves'
import { coastOf, noise, shoreAt } from './land'
import { bearing } from './measures'

type Box = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number]
/** Simple blocks, a unit long, high and deep, that stand on the middle of their foot: boxes, and over the last a hipped roof if it is asked for. */
function massing(boxes: readonly Box[], hip = 0): Shape {
  const [position, normal]: [number[], number[]] = [[], []]
  const face = (n: readonly number[], ...corners: readonly number[][]) => {
    for (let i = 2; i < corners.length; i++) for (const corner of [corners[0], corners[i - 1], corners[i]]) {
      position.push(...corner)
      normal.push(...n)
    }
  }
  boxes.forEach(([a, b, c, d, e, f], i) => {
    face([0, 0, 1], [a, b, f], [d, b, f], [d, e, f], [a, e, f])
    face([0, 0, -1], [d, b, c], [a, b, c], [a, e, c], [d, e, c])
    face([1, 0, 0], [d, b, f], [d, b, c], [d, e, c], [d, e, f])
    face([-1, 0, 0], [a, b, c], [a, b, f], [a, e, f], [a, e, c])
    if (!hip || i < boxes.length - 1) return face([0, 1, 0], [a, e, f], [d, e, f], [d, e, c], [a, e, c])
    const [l, r, m, o, top] = [a + 0.28, d - 0.28, (c + f) / 2, 0.04, e + hip]
    face([0, 0.8, 0.6], [a - o, e, f + o], [d + o, e, f + o], [r, top, m], [l, top, m])
    face([0, 0.8, -0.6], [d + o, e, c - o], [a - o, e, c - o], [l, top, m], [r, top, m])
    face([0.6, 0.8, 0], [d + o, e, f + o], [d + o, e, c - o], [r, top, m])
    face([-0.6, 0.8, 0], [a - o, e, c - o], [a - o, e, f + o], [l, top, m])
  })
  return shapeOf({ position: values(position, 3), normal: values(normal, 3) })
}

/** All broad: with rooms on the roof, standing back storey over storey, in two parts of unequal height, tiled, and tiled between two wings. */
export const SHAPES: Record<string, () => Shape> = {
  slab: () => massing([[-0.5, 0, -0.5, 0.5, 0.86, 0.5], [-0.36, 0.86, -0.4, 0.34, 0.98, 0.28], [0.06, 0.98, -0.3, 0.16, 1.05, 0]]),
  stepped: () => massing([[-0.5, 0, -0.5, 0.5, 0.64, 0.5], [-0.5, 0.64, -0.5, 0.42, 0.82, 0.2], [-0.4, 0.82, -0.5, 0.26, 1, -0.06]]),
  pair: () => massing([[-0.5, 0, -0.5, 0.04, 1, 0.36], [0.04, 0, -0.4, 0.5, 0.78, 0.5], [-0.38, 1, -0.3, -0.12, 1.06, 0.1]]),
  house: () => massing([[-0.5, 0, -0.5, 0.5, 0.82, 0.5]], 0.18),
  wings: () => massing([[-0.5, 0, -0.5, -0.24, 0.94, 0.5], [0.24, 0, -0.5, 0.5, 0.94, 0.5], [-0.24, 0, -0.5, 0.24, 0.84, 0.34]], 0.14),
}
// cream, ochre, pink and white
const WALLS = ['#ebdfc4', '#ebe4d2', '#e6d2a8', '#e6c2a6', '#ebe6da', '#e0c792', '#e8cfbc', '#ebe2cc']

/** What nobody may build on: the spots of what is built by itself, and how far round each. */
export type Kept = readonly (readonly [spot: Spot, within: number])[]
export interface Standing { shape: string; stand: Stand }

export const block = (at: Work['at'], [u, v]: Spot, turn: number, [long, high, deep]: readonly [number, number, number], colour: string): Stand => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const foot = Math.min(...[-1, 1].flatMap((a) => [-1, 1].map((b) => at(u + c * a * long / 2 + s * b * deep / 2, v - s * a * long / 2 + c * b * deep / 2)))) - 2
  return { at: [u, foot, v], turn, size: [long, high + at(u, v) - foot, deep], colour: new Color(colour) }
}

/** Streets one over another: how far each lies from the quay, further apart as the hill steepens, and how many storeys its houses have at least and at most. */
const STREETS = 12
const inlandOf = (row: number) => 25 + row * 53 + row * row * 2
const storeysOf = (row: number): Spot => [Math.round(5 - 3 * smooth(5, 10, row)), Math.round(7 + 3 * smooth(0, 4, row) - 7 * smooth(4, 11, row))]
/** The few towers that there are, each by itself, all along the town. Where each truly stands has to be seen on the map. */
const TOWERS = 7

/** The town climbs in terraces: streets that follow the shore, one over another, with broad houses side by side along them, a wall under each garden, and green between. */
export function town(work: Work, kept: Kept) {
  const { at, whole, to, k } = work
  const random = chance(1297)
  const coast = coastOf(at)
  const found = new Map<string, Stand[]>()
  const green: Crown[] = []
  const free = ([u, v]: Spot, more = 0) => !kept.some(([[p, q], within]) => Math.hypot(u - p, v - q) < within + more)
  const put = (shape: string, stand: Stand) => found.set(shape, [...found.get(shape) ?? [], stand])
  const tree = (u: number, v: number, high: number, kind?: Crown['kind']) => { const y = at(u, v); if (y > 1.5 && free([u, v])) green.push({ at: [u, v], y, high, kind }) }
  const towers = Array.from({ length: TOWERS }, (_, i) => { const b = 277 + i * 12.6 + Math.sin(i * 2.3) * 3; return bearing(b, coast(b) + 420 + Math.sin(i * 1.9 + 1) * 130) }).filter((spot) => spot.every(Number.isFinite)) // where there is a shore
  towers.forEach((_, i) => { const [storeys, long] = [20 + i * 5 % 9, 26 + i * 3 % 8]; put('slab', block(at, towers[i], Math.atan2(-towers[i][0], -towers[i][1]) + (i % 3 - 1) * 0.3, [long, storeys * 3.1 + 3, 20], WALLS[i % 2 ? 1 : 4])) })

  k.group = 'the terraces'
  for (let row = 0; row < STREETS; row++) {
    const [inland, [low, high]] = [inlandOf(row), storeysOf(row)]
    const bend = (b: number) => (noise(b * 0.11, row * 0.7) - 0.5) * 26 + Math.sin(b * 0.17 + row * 0.35) * Math.min(18, inland * 0.14)
    const line = (b: number): Spot => bearing(b, (row ? coast(b) : shoreAt(at, b)) + inland + (row ? bend(b) : 0))
    let wall: Spot | null = null
    for (let b = 255 + random(); b < 412;) {
      const spot = line(b)
      const r = Math.hypot(...spot)
      if (!Number.isFinite(r)) { b += 1; wall = null; continue }
      const y = at(...spot)
      const aside = smooth(350, 374, b) * 0.62 + smooth(262, 255, b) * 0.6
      const villas = row > 8 || aside > 0.3
      const long = villas ? 13 + random() * 9 : 22 + random() ** 1.4 * 26
      const step = (long + (villas ? 8 + random() * 16 : random() < 0.16 ? 14 + random() * 10 : 2.5 + random() * 3)) * 57.3 / r
      const middle = line(b + step / 2)
      const ends = [line(b), line(b + step)]
      b += step
      if (!ends.flat().every(Number.isFinite) || y < 1 || y > 300 || (b > 380 && row > 6)) { wall = null; continue }
      // the street runs from one end to the other, and the house looks over it to the sea
      const way: Spot = [ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]]
      const size = Math.hypot(...way)
      const down: Spot = [-way[1] / size, way[0] / size]
      const sea = down[0] * middle[0] + down[1] * middle[1] < 0 ? 1 : -1
      const out = (metres: number, from = middle): Spot => [from[0] + down[0] * sea * metres, from[1] + down[1] * sea * metres]
      const park = noise(b * 0.16 + row * 3.1, row * 0.55) > 0.7 || random() < smooth(6, 11, row) * 0.34 + aside * 0.55
      const open = free(middle, long * 0.4) && towers.every(([u, v]) => Math.hypot(middle[0] - u, middle[1] - v) > 32)
      // the wall that holds its garden, from one plot to the next
      const [p, q] = [out(13, ends[0]), out(13, ends[1])]
      if (whole && row && open && !villas && at(...p) > 2 && at(...q) > 2) {
        const [from, top] = [wall ?? p, 2.6]
        const [low0, low1] = sea > 0 ? [q, from] : [from, q]
        k.quad('stucco', [low0[0], at(...low0) - 3, low0[1]], [low1[0], at(...low1) - 3, low1[1]], [low1[0], at(...low1) + top, low1[1]], [low0[0], at(...low0) + top, low0[1]], '#d2c5a8')
        wall = q
      } else wall = null
      if (park || !open) {
        for (let i = 0; i < 7; i++) tree(middle[0] + (random() - 0.5) * size, middle[1] + (random() - 0.5) * 34, 7 + random() * 6, random() < 0.16 ? 'pine' : random() < 0.14 ? 'spire' : row > 6 ? 'copse' : 'grove')
        continue
      }
      const storeys = Math.round(villas ? 2 + random() * 1.6 : low + random() * (high - low) + (random() < 0.07 ? 3 : 0))
      const turn = Math.atan2(down[0] * sea, down[1] * sea) + (villas ? (random() - 0.5) * 0.4 : 0)
      const shape = villas ? 'house' : storeys < 7 && random() < 0.72 ? (random() < 0.6 ? 'house' : 'wings') : ['slab', 'stepped', 'pair', 'stepped', 'wings'][Math.floor(random() * 5)]
      put(shape, block(at, middle, turn, [long, storeys * 3.1 + (shape === 'house' ? 3 : 2), villas ? 10 + random() * 3 : 13 + random() * 3], WALLS[Math.floor(random() * WALLS.length)]))
      // the garden before it, and what grows on the slope behind
      for (let s = -long / 2; s < long / 2 + 4; s += 8.5) {
        const spot_ = out(10 + random() * 4, [middle[0] + way[0] / size * s, middle[1] + way[1] / size * s])
        if (row && random() < 0.62) tree(spot_[0], spot_[1], 4.5 + random() * 4.5, random() < 0.1 ? 'spire' : 'copse')
      }
      if (row > 2 && random() < 0.75) for (let i = 0; i < 3; i++) { const behind = out(-16 - random() * 10); tree(behind[0] + (random() - 0.5) * size, behind[1] + (random() - 0.5) * 12, 6 + random() * 5, 'copse') }
    }
  }
  // palms along the quay
  for (let b = 258; b < 372; b += 0.95) { const from = shoreAt(at, b); if (Number.isFinite(from)) tree(...bearing(b, from + 7), 8 + random() * 3, 'palm') }
  // woods on the slopes over it, which thin out where the rock comes through
  for (let i = 0; i < 190; i++) {
    const [b, r] = [250 + random() * 156, 1300 + random() * 1100]
    const middle = bearing(b, r)
    if (r < coast(b) + 560 || noise(b * 0.3, r / 500) < 0.42 || at(...middle) > 330) continue
    for (let n = 4 + random() * 7; n > 0; n--) tree(middle[0] + (random() + random() - 1) * 46, middle[1] + (random() + random() - 1) * 46, 6 + random() * 6, random() < 0.12 ? 'pine' : 'copse')
  }
  for (const [shape, stands] of found) to.crowd(to.shape(`town ${shape}`, SHAPES[shape]), stands, { name: `town ${shape}`, frame: 'building', finish: 'blocks' })
  grove(work, green)
}

/** The lamps of the streets: a line along the quay, and roads that climb and wind along the hill. */
export function streetLights({ at, whole }: Work): [number, number, number][] {
  const beads: [number, number, number][] = []
  const put = (b: number, r: number, up: number) => {
    const [u, v] = bearing(b, r)
    const y = at(u, v)
    if (y > 0.5) beads.push([u, y + up, v])
  }
  const step = whole ? 0.55 : 1.1
  for (let b = 258; b < 372; b += step) {
    const from = shoreAt(at, b)
    if (!Number.isFinite(from)) continue
    put(b, from + 9, 6)
    for (const [inland, sway, wave] of [[150, 45, 0.16], [340, 70, 0.11], [560, 60, 0.09]]) put(b + 0.2, from + inland + Math.sin(b * wave + inland) * sway, 7)
  }
  return beads
}

import type { Point } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { BACK, DOOR, EAVES, FLOOR, FRONT, HALF, LOG, PORCH, RISE } from './measures'
import type { Solid } from './Solid'

// A handmade cabin of peeled logs, eight metres by six, its gable and its porch to the water.

const [PEELED, TIES, SAWN, LIME] = [['#a9744a', '#a06d45', '#b07c52', '#97683f', '#a47650'], ['#8a6446', '#835d40', '#916b4b'], '#d3a878', '#cdbfae']
const SHAKES = ['#7b7068', '#665c57', '#857a70', '#70655e', '#5d5551', '#8b8176']
const [FRAME, PLUM, BOARD, IRON] = ['#55392a', '#5a3a70', '#a88463', '#2b2a2c']
const COURSE = LOG * 2
const COURSES = 9
/** How far logs stand out past a corner. */
const PAST = 0.45
/** The roof lies over the gables and the eaves, and its height over a spot across the cabin. */
const [OVER, THICK] = [0.7, 0.16]
const SLOPE = RISE / HALF
const roofAt = (u: number) => EAVES + RISE - Math.abs(u) * SLOPE + 0.3

/** An opening in a wall: its middle along the wall, its width, and its foot and top over the floor; panes across and up. */
interface Hole { s: number; w: number; y0: number; y1: number; panes?: readonly [number, number] }
const FRONTS: Hole[] = [DOOR, { s: -2.35, w: 1.75, y0: 0.75, y1: 2.5, panes: [2, 2] }, { s: 2.35, w: 1.75, y0: 0.75, y1: 2.5, panes: [2, 2] }]
const BACKS: Hole[] = [{ s: -1.9, w: 1.3, y0: 1, y1: 2.2, panes: [2, 2] }, { s: 1.9, w: 1.3, y0: 1, y1: 2.2, panes: [2, 2] }]
const NORTH: Hole[] = [{ s: -2.5, w: 1.3, y0: 0.95, y1: 2.25, panes: [2, 2] }, { s: 0.35, w: 1.3, y0: 0.95, y1: 2.25, panes: [2, 2] }]
const SOUTH: Hole[] = [{ s: 0.95, w: 1.2, y0: 0.95, y1: 2.25, panes: [2, 2] }]
const ATTIC: Hole = { s: 0, w: 1.5, y0: 4.02, y1: 5.17, panes: [3, 2] }

/** What is left of a run once the holes at that height are cut from it. */
function pieces(from: number, to: number, y: number, holes: readonly Hole[]) {
  const cut = holes.filter(({ y0, y1 }) => y > FLOOR + y0 - 0.05 && y < FLOOR + y1 + 0.05).sort((a, b) => a.s - b.s)
  const left: [number, number][] = []
  let at = from
  for (const { s, w } of cut) {
    left.push([at, s - w / 2 - 0.04])
    at = s + w / 2 + 0.04
  }
  return [...left, [at, to] as [number, number]].filter(([a, b]) => b - a > 0.05)
}

/** A wall of logs. `spot` tells where a place along it lies, so far out; `lift` is for the walls whose logs lie half a log higher. */
function wall(s: Solid, random: () => number, spot: (along: number, y: number, out: number) => Point, [from, to]: readonly [number, number], holes: readonly Hole[], lift: number, flip: boolean) {
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]
  for (let i = 0; i < COURSES; i++) {
    const y = FLOOR + LOG + i * COURSE + lift * (i < COURSES - 1 ? 1 : 0.25)
    for (const [a, b] of pieces(from - PAST, to + PAST, y, holes)) {
      const thick = LOG * (1.02 + random() * 0.05)
      const line: Point[] = [spot(a, y, 0), spot(b, y, 0)]
      s.bar('wood', line, thick, pick(PEELED), { ends: SAWN, sawn: true })
    }
    for (const [a, b] of pieces(from, to, y, holes)) for (const out of [LOG * 0.52]) {
      const [p, q, r, t] = [spot(a, y, out), spot(b, y, out), spot(b, y + COURSE, out), spot(a, y + COURSE, out)]
      s.flat('wood', flip ? [q, p, t, r] : [p, q, r, t], LIME, [[0, 0], [0, 0], [0, 0], [0, 0]])
    }
  }
}

/** A window or a door frame that stands a little out of the logs, with the lit room behind it. */
function opening(s: Solid, place: (make: () => void) => void, { s: mid, w, y0, y1, panes }: Hole, fine: boolean) {
  const [low, high, out] = [FLOOR + y0, FLOOR + y1, LOG + 0.05]
  const wide = 0.11
  place(() => {
    for (const side of [-1, 1]) s.box('wood', [mid + side * (w / 2 + wide / 2 - 0.02), (low + high) / 2, out - 0.13], [wide, high - low + wide, 0.3], FRAME)
    s.box('wood', [mid, high + wide / 2 - 0.02, out - 0.12], [w + wide * 2 + 0.1, wide, 0.34], FRAME)
    if (!panes) return
    s.box('wood', [mid, low - 0.05, out - 0.1], [w + wide * 2 + 0.14, 0.09, 0.4], FRAME)
    const glass = out - 0.16
    s.flat('hearth', [[mid - w / 2, low, glass], [mid + w / 2, low, glass], [mid + w / 2, high, glass], [mid - w / 2, high, glass]], '#ffffff')
    const [nx, ny] = panes
    for (let i = 0; i < nx; i++) { // each sash with its own bars
      const [a, b] = [mid - w / 2 + w * i / nx, mid - w / 2 + w * (i + 1) / nx]
      for (const x of [a + 0.03, b - 0.03]) s.box('wood', [x, (low + high) / 2, glass + 0.03], [0.065, high - low, 0.06], FRAME, 'kb')
      for (const y of [low + 0.03, high - 0.03]) s.box('wood', [(a + b) / 2, y, glass + 0.03], [b - a, 0.065, 0.06], FRAME, 'k')
      if (fine) for (let j = 1; j < ny; j++) s.box('wood', [(a + b) / 2, low + (high - low) * j / ny, glass + 0.025], [b - a, 0.045, 0.04], FRAME, 'k')
    }
  })
}

function walls(s: Solid, fine: boolean) {
  const random = chance(1847)
  const along = (z: number, way: number) => (a: number, y: number, out: number): Point => [a, y, z + out * way]
  const across = (x: number, way: number) => (a: number, y: number, out: number): Point => [x + out * way, y, a]
  wall(s, random, along(FRONT, 1), [-HALF, HALF], FRONTS, 0, false)
  wall(s, random, along(BACK, -1), [-HALF, HALF], BACKS, 0, true)
  wall(s, random, across(-HALF, -1), [BACK, FRONT], NORTH, LOG, false)
  wall(s, random, across(HALF, 1), [BACK, FRONT], SOUTH, LOG, true)
  // the gables, of shorter and shorter logs
  for (const [z, way] of [[FRONT, 1], [BACK, -1]] as const) {
    for (let y = EAVES + LOG; roofAt(0) - y > 0.5; y += COURSE) {
      const reach = (EAVES + RISE + 0.12 - y) / SLOPE
      for (const [a, b] of pieces(-reach, reach, y, way > 0 ? [ATTIC] : [])) s.bar('wood', [[a, y, z], [b, y, z]], LOG * 1.04, PEELED[Math.floor(random() * 5)], { ends: SAWN, sawn: true })
    }
    const holed = way > 0 ? [[-HALF, -ATTIC.w / 2], [ATTIC.w / 2, HALF]] : [[-HALF, 0], [0, HALF]]
    for (const [a, b] of holed) {
      const face: Point[] = [[a, EAVES, z + 0.1 * way], [b, EAVES, z + 0.1 * way], [b, roofAt(b) - 0.25, z + 0.1 * way], [a, roofAt(a) - 0.25, z + 0.1 * way]]
      s.flat('wood', way > 0 ? face : face.reverse(), LIME, [[0, 0], [0, 0], [0, 0], [0, 0]])
    }
  }
  for (const hole of [...FRONTS, ATTIC]) opening(s, (make) => s.at([0, 0, FRONT], 0, make), hole, fine)
  for (const hole of BACKS) opening(s, (make) => s.at([0, 0, BACK], 180, make), hole, fine)
  for (const hole of NORTH) opening(s, (make) => s.at([-HALF, 0, 0], -90, make), hole, fine)
  for (const hole of SOUTH) opening(s, (make) => s.at([HALF, 0, 0], 90, make), { ...hole, s: -hole.s }, fine)
  // the door, of five planks, with a small light in it, hinges and a latch
  const z = FRONT + 0.1
  for (let i = 0; i < 5; i++) s.box('wood', [-0.42 + i * 0.21, FLOOR + 1.2, z + (i % 2) * 0.006], [0.2, 2.38, 0.06], i % 2 ? PLUM : '#634079', 'k')
  for (const y of [0.35, 1.25]) s.box('wood', [0, FLOOR + y, z + 0.045], [0.98, 0.15, 0.035], '#4e3162', 'k')
  s.flat('hearth', [[-0.2, FLOOR + 1.6, z + 0.045], [0.2, FLOOR + 1.6, z + 0.045], [0.2, FLOOR + 2.1, z + 0.045], [-0.2, FLOOR + 2.1, z + 0.045]], '#ffffff')
  for (const [x, y, w, h] of [[-0.22, 1.85, 0.05, 0.58], [0.22, 1.85, 0.05, 0.58], [0, 1.58, 0.49, 0.05], [0, 2.12, 0.49, 0.05], [0, 1.85, 0.03, 0.5]]) s.box('wood', [x, FLOOR + y, z + 0.05], [w, h, 0.05], '#4e3162', 'k')
  s.ball('gloss', [0.42, FLOOR + 1.05, z + 0.1], [0.045, 0.045, 0.045], '#8f7a4a', 8)
}

/** Cedar shakes, each split by hand, in courses that lie one over another; grey, and green with moss to the north. */
function roof(s: Solid, fine: boolean, plain: boolean) {
  const random = chance(77)
  const [front, back] = [PORCH + OVER, BACK - OVER]
  const eave = HALF + OVER
  const long = Math.hypot(1, SLOPE)
  const slope = (u: number, up: number): [number, number] => [u + up * SLOPE / long, roofAt(u) + up / long]
  for (const side of [-1, 1]) {
    const quad = (a: Point, b: Point, c: Point, d: Point, colour: string, metres?: readonly [number, number][]) => s.flat('wood', side > 0 ? [a, b, c, d] : [b, a, d, c], colour, metres)
    const count = Math.round(eave * long / 0.4)
    for (let i = 0; i < count; i++) {
      const [u0, u1] = [eave * (1 - i / count), eave * (1 - (i + 1) / count)]
      let z = front
      while (z > back + 0.01) {
        const wide = Math.min(z - back, fine ? 0.13 + random() * 0.17 : (front - back) / (plain ? 1 : 9))
        const [lift, hang] = fine ? [0.05 + random() * 0.03, random() * 0.07] : [0.06, 0]
        const point = (u: number, up: number, v: number): Point => {
          const [x, y] = slope(u, up)
          return [x * side, y, v]
        }
        const moss = side < 0 && random() < 0.3 + 0.2 * i / count
        const colour = moss ? ['#6d7350', '#5f6a48', '#737558'][Math.floor(random() * 3)] : SHAKES[Math.floor(random() * SHAKES.length)]
        const gap = fine ? 0.012 : 0
        const [a, b] = [z - gap, z - wide + gap]
        const low = u0 + hang
        const at = random() * 40
        quad(point(low, lift, a), point(low, lift, b), point(u1 - 0.02, 0.02, b), point(u1 - 0.02, 0.02, a), colour, [[0, at], [0, at + wide], [0.5, at + wide], [0.5, at]])
        quad(point(low, -0.01, a), point(low, -0.01, b), point(low, lift, b), point(low, lift, a), '#4a413c')
        z -= wide
      }
    }
    // its underside and its edges, and the boards along its gables
    const edge = (u: number, up: number): [number, number] => {
      const [x, y] = slope(u, up)
      return [x * side, y]
    }
    const [[lx, ly], [hx, hy]] = [edge(eave, -THICK), [0, roofAt(0) - THICK * long] as const]
    const under: Point[] = [[lx, ly, back], [lx, ly, front], [hx, hy, front], [hx, hy, back]]
    s.flat('wood', side > 0 ? under : [...under].reverse(), '#8d6b4c')
    for (const [v, way] of [[front, 1], [back, -1]] as const) {
      const [tx, ty] = edge(eave, 0.05)
      const board: Point[] = [[lx, ly - 0.05, v + 0.03 * way], [hx, hy - 0.05, v + 0.03 * way], [0, roofAt(0) + 0.06, v + 0.03 * way], [tx, ty, v + 0.03 * way]]
      s.flat('wood', side * way > 0 ? [...board].reverse() : board, '#6b4c36')
      const behind = board.map(([x, y]): Point => [x, y, v - 0.03 * way])
      s.flat('wood', side * way > 0 ? behind : [...behind].reverse(), '#6b4c36')
    }
    const [ex, ey] = edge(eave, 0.02)
    const fascia: Point[] = [[lx, ly, front], [lx, ly, back], [ex, ey, back], [ex, ey, front]]
    s.flat('wood', side > 0 ? fascia : [...fascia].reverse(), '#5f4431')
    // round rafters, seen under the eaves
    if (fine) for (let v = back + 0.5; v < front - 0.2; v += 0.72) s.bar('wood', [[lx * 0.985, ly - 0.06, v], [side * 0.15, roofAt(0.15) - THICK * long - 0.08, v]], 0.07, TIES[1], { sides: 6, ends: SAWN })
  }
  s.bar('wood', [[0, roofAt(0) + 0.05, front + 0.04], [0, roofAt(0) + 0.05, back - 0.04]], 0.12, '#5d5551', { ends: '#8b8176' })
}

/** The porch: four posts of log, a truss open to the lake, rails of thin poles, its floor and its steps. */
function porch(s: Solid, fine: boolean) {
  const posts = [-HALF, -1.3, 1.3, HALF]
  const v = PORCH - 0.1
  const beam = EAVES - 0.1
  for (const u of posts) s.bar('wood', [[u, FLOOR, v], [u, (FLOOR + beam) / 2, v], [u, beam, v]], [0.185, 0.17, 0.165], TIES[0])
  s.bar('wood', [[-HALF - OVER + 0.12, beam + 0.1, v], [HALF + OVER - 0.12, beam + 0.1, v]], 0.19, TIES[2], { ends: SAWN, sawn: true })
  for (const side of [-1, 1]) {
    s.bar('wood', [[side * HALF, beam + 0.05, FRONT - 0.2], [side * HALF, beam + 0.05, PORCH + 0.45]], 0.19, TIES[1], { ends: SAWN, sawn: true })
    s.bar('wood', [[side * (HALF + 0.35), roofAt(HALF + 0.35) - 0.42, v], [0, roofAt(0) - 0.44, v]], 0.15, TIES[0], { ends: SAWN, sawn: true })
    s.bar('wood', [[side * 0.1, beam + 0.3, v], [side * 1.75, roofAt(1.75) - 0.5, v]], 0.105, TIES[2])
    // braces from the posts to the beam
    s.bar('wood', [[side * (HALF - 0.1), beam - 0.75, v], [side * (HALF - 0.85), beam + 0.02, v]], 0.075, TIES[1])
    const rail = (a: Point, b: Point) => {
      const at = (t: number, y: number): Point => [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]
      for (const y of [0.18, 0.95]) s.bar('wood', [at(0, FLOOR + y), at(1, FLOOR + y)], y > 0.5 ? 0.06 : 0.045, TIES[2], { sides: Math.min(s.sides, 7) })
      const many = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / (fine ? 0.17 : 0.34))
      for (let i = 1; i < many; i++) s.bar('wood', [at(i / many, FLOOR + 0.18), at(i / many, FLOOR + 0.94)], 0.022, i % 3 ? PEELED[1] : PEELED[3], { sides: fine ? 5 : 3, ends: '' })
    }
    rail([side * 1.3, 0, v], [side * HALF, 0, v])
    rail([side * HALF, 0, v], [side * HALF, 0, FRONT + 0.25])
  }
  s.bar('wood', [[0, beam + 0.2, v], [0, roofAt(0) - 0.45, v]], 0.14, TIES[0])
  s.bar('wood', [[0, roofAt(0) - 0.36, FRONT], [0, roofAt(0) - 0.36, PORCH + OVER - 0.05]], 0.15, TIES[1], { ends: SAWN, sawn: true })
  // the floor, in planks
  const [west, east, north, south] = [-HALF - 0.55, HALF + 0.55, FRONT - 0.2, PORCH + 0.35]
  const many = fine ? 14 : 5
  for (let i = 0; i < many; i++) {
    const wide = (south - north) / many
    s.box('wood', [(west + east) / 2, FLOOR - 0.03, north + wide * (i + 0.5)], [east - west, 0.06, wide - 0.012], [BOARD, '#9c7a5b', '#b08c6a'][i % 3])
  }
  s.box('wood', [0, FLOOR - 0.16, south - 0.08], [east - west, 0.2, 0.08], '#7a5a42')
  for (const side of [-1, 1]) s.box('wood', [side * (HALF + 0.3), FLOOR - 0.1, (BACK + south) / 2 - 0.1], [0.5, 0.08, south - BACK + 0.4], '#8d6b4c')
  for (let i = 0; i < 3; i++) {
    const [y, z] = [FLOOR - (i + 1) * 0.25, south + 0.17 + i * 0.32]
    s.box('wood', [0, y - 0.035, z], [2.1, 0.07, 0.34], [BOARD, '#9c7a5b', '#a5805f'][i])
    for (const side of [-1, 1]) s.box('wood', [side * 0.95, (y - 0.35) / 2 - 0.05, z], [0.09, y + 0.3, 0.3], '#7a5a42')
  }
}

/** The foundation and the chimney, of stones from the lake. */
function masonry(s: Solid) {
  const [south, out] = [PORCH + 0.1, 0.1]
  const block = (a: Point, b: Point, colour: string, skip = 'b') => s.box('cobbles', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], colour, skip)
  block([-HALF - out, -1, BACK - out], [HALF + out, FLOOR - 0.06, south], '#97908a', 'bt')
  // chimney: a broad foot, shoulders that draw in, a stack, and its cap
  const [x0, z0, z1] = [HALF + 0.1, -2.15, 0.15]
  const top = roofAt(0) + 1.1
  block([x0, -1, z0], [x0 + 1.1, FLOOR + 2.3, z1], '#97908a')
  const [a, b, c, d] = [z0 + 0.45, z1 - 0.45, FLOOR + 2.3, FLOOR + 2.95]
  const [X, N] = [x0 + 1.1, x0 + 0.92]
  s.flat('cobbles', [[X, c, z1], [X, c, z0], [N, d, a], [N, d, b]], '#8d867f')
  s.flat('cobbles', [[x0, c, z1], [X, c, z1], [N, d, b], [x0, d, b]], '#8d867f')
  s.flat('cobbles', [[X, c, z0], [x0, c, z0], [x0, d, a], [N, d, a]], '#8d867f')
  block([x0, d, a], [N, top, b], '#948d86', 'bt')
  s.box('cobbles', [(x0 + N) / 2, top + 0.06, (a + b) / 2], [N - x0 + 0.24, 0.13, b - a + 0.24], '#a39c94')
  s.box('cobbles', [(x0 + N) / 2, top + 0.2, (a + b) / 2], [N - x0 - 0.3, 0.2, b - a - 0.4], '#2a2624')
}

function rockingChair(s: Solid, [x, z]: readonly [number, number], turn: number, fine: boolean) {
  s.at([x, FLOOR, z], turn, () => {
    const [wood, dark] = ['#8d6545', '#6b4a33']
    for (const side of [-0.27, 0.27]) {
      s.bar('wood', [[side, 0.16, -0.52], [side, 0.05, -0.25], [side, 0.03, 0.05], [side, 0.06, 0.3], [side, 0.14, 0.48]], 0.024, dark, { sides: 5 })
      s.bar('wood', [[side, 0.05, 0.26], [side, 0.66, 0.24]], 0.024, wood, { sides: 5 })
      s.bar('wood', [[side, 0.05, -0.18], [side, 0.44, -0.2], [side * 0.94, 1.16, -0.42]], 0.024, wood, { sides: 5 })
      s.box('wood', [side, 0.68, 0.03], [0.09, 0.03, 0.56], wood)
    }
    s.box('wood', [0, 0.43, 0.02], [0.52, 0.04, 0.5], '#9b7350')
    for (const [y, back] of [[1.14, -0.415], [0.62, -0.26]]) s.box('wood', [0, y, back], [0.52, 0.09, 0.03], wood)
    for (let i = 0; i < (fine ? 5 : 2); i++) {
      const u = fine ? -0.18 + i * 0.09 : -0.1 + i * 0.2
      s.bar('wood', [[u, 0.64, -0.265], [u, 1.12, -0.41]], 0.014, wood, { sides: 4, ends: '' })
    }
  })
}

/** What is in use on the porch: chairs, boots, a broom, rods, a basin, the lamp, and a small chest of drawers, one of them a hand open. */
function things(s: Solid, { lamps, whole }: Work) {
  rockingChair(s, [-2.35, 3.35], 14, whole)
  rockingChair(s, [2.75, 3.5], -18, whole)
  s.at([1.28, FLOOR, FRONT + 0.5], 0, () => {
    s.box('wood', [0, 0.42, 0], [0.62, 0.84, 0.42], '#7c8f7a')
    s.box('wood', [0, 0.86, 0], [0.7, 0.04, 0.48], '#8d6b4c')
    for (let i = 0; i < 4; i++) {
      const open = i === 1 ? 0.13 : 0
      s.box('wood', [0, 0.14 + i * 0.19, 0.215 + open], [0.55, 0.165, 0.025], '#8a9c87')
      s.ball('gloss', [0, 0.14 + i * 0.19, 0.245 + open], [0.02, 0.02, 0.02], '#c9a75a', 6)
      if (open) s.box('wood', [0, 0.14 + i * 0.19 - 0.02, 0.15 + open / 2], [0.5, 0.12, 0.13], '#5c6b59')
    }
    s.ball('gloss', [0.12, 0.95, 0], [0.17, 0.07, 0.17], '#e6e6e2', 10) // an enamel basin
  })
  for (const x of [0.66, 0.84]) s.at([x - 1.75, FLOOR, FRONT + 0.42], 12, () => { // boots
    s.bar('wood', [[0, 0.02, 0], [0, 0.3, -0.01]], [0.055, 0.062], '#4a3a2c', { sides: 7, ends: '#1c1714' })
    s.ball('wood', [0, 0.05, 0.1], [0.05, 0.05, 0.13], '#4a3a2c', 7)
  })
  s.bar('wood', [[-3.45, FLOOR + 0.3, FRONT + 0.5], [-3.6, FLOOR + 1.6, FRONT + 0.27]], 0.016, '#b98f62', { sides: 5 })
  s.at([-3.43, FLOOR + 0.16, FRONT + 0.52], 0, () => s.loft('wood', [[0, 0, -0.03, 0.16, 0.16], [0, 0, 0.03, 0.16, 0.16]], '#c9a464', { sides: 6, square: 5 }), -8)
  for (const [x, lean] of [[3.45, 0.12], [3.62, 0.05]]) s.bar('wood', [[x, FLOOR, FRONT + 0.55], [x + lean, FLOOR + 2.4, FRONT + 0.25]], [0.016, 0.005], '#3b2a20', { sides: 4 })
  // the lamp in the middle of the truss
  const [y, v] = [EAVES - 0.75, PORCH - 0.55]
  s.bar('wood', [[0, EAVES + 1.4, v], [0, y + 0.28, v]], 0.012, IRON, { sides: 4 })
  s.skin('gloss', [[0.17, y + 0.2], [0.05, y + 0.3], [0.02, y + 0.34]].map(([r, h]) => Array.from({ length: 8 }, (_, j): Point => [Math.sin(j / 4 * Math.PI) * r, h, v + Math.cos(j / 4 * Math.PI) * r])), IRON)
  lamps.push({ u: 0, v, y, round: true })
}

/** Split logs under the eaves on the north side, and an axe in its block. */
function woodpile(s: Solid, fine: boolean) {
  const random = chance(5)
  const [x0, z0] = [-HALF - 1.05, -2.6]
  const r = fine ? 0.075 : 0.13
  const rows = Math.floor(1.3 / (r * 1.75))
  for (let row = 0; row < rows; row++) for (let z = z0 + (row % 2) * r; z < z0 + 2.2; z += r * 2) {
    const size = r * (0.85 + random() * 0.2)
    const y = r + row * r * 1.75
    s.bar('wood', [[x0 - 0.02 - random() * 0.05, y, z], [x0 + 0.5, y, z]], size, TIES[Math.floor(random() * 3)], { sides: 5 + Math.floor(random() * 2), ends: random() < 0.7 ? SAWN : '#c0915f', sawn: true })
  }
  for (const z of [z0 - 0.12, z0 + 2.3]) s.bar('wood', [[x0 + 0.25, 0, z], [x0 + 0.25, 1.5, z]], 0.05, TIES[0], { sides: 5 })
}

/** All of the cabin. `plain` is for the one that hangs upside down in the lake. */
export function cabin(s: Solid, work: Work, plain = false) {
  const fine = work.whole && !plain
  walls(s, fine)
  roof(s, fine, plain)
  porch(s, fine)
  masonry(s)
  if (plain) return
  things(s, work)
  woodpile(s, fine)
}

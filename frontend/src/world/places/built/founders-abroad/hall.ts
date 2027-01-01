import type { Point } from '../../kit/building/Faces'
import { wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { BAY, BRICK, DEEP, FLOOR, HALF, type Hall, LONG, PALE, PLATE, REACH, SHORT, VERANDA } from './measures'
import { blade, type Hole, pierced, strut } from './shapes'

/** Under the steel a mat of papyrus and the rafters. */
const THICK = 0.14
const [TILE, LIME, CONCRETE, STONE, MAT] = ['#8f5a4a', '#c9b596', '#b9b0a3', '#8d7f74', '#c8a86a']
const WALL = 0.3
/** How far up its slope a blade is at a distance before the middle of the walls. */
const over = ({ low, high }: typeof LONG | typeof SHORT, v: number) => low[1] + (high[1] - low[1]) * (v - low[0]) / (high[0] - low[0])
/** Where the long roof ends and the short one begins. */
const CREST = -0.72

/** What is open in the front of a hall, by its middle from the middle of the front: open brickwork at the ends, then windows, and the door. */
const [OPEN, GLAZED, DOOR] = [[-2 * BAY, 2 * BAY], [-BAY, BAY], { wide: 1.8, high: 2.5 }]
const LATTICE = { wide: 2.4, low: 0.5, high: 3.05 }
const WINDOW = { wide: 2.34, low: 0.8, high: 2.6 }

/** One of the three halls: walls of brick, a deep veranda, and a roof of two thin blades with a band of glass between them. */
export function hall({ k, whole, random, detail }: Work, { u, v, level, paint }: Hall) {
  const floor = level + FLOOR
  const at = (x: number, y: number, z: number): Point => [u + x, floor + y, v + z]
  const box = (finish: string, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], colour: string, skip = '') => k.box(finish, at(x0, y0, z0), at(x1, y1, z1), colour, skip)
  const spot = (x: number, z: number) => [u + x, v + z] as const
  k.group = 'own halls'

  // the foot of field stones, the tiles of the veranda and a step along it
  box('fieldstone', [-HALF - 0.25, HALF + 0.25], [-0.9, -0.03], [-DEEP - 0.25, VERANDA], STONE, 't')
  k.cap('paving', [spot(-HALF - 0.3, DEEP), spot(HALF + 0.3, DEEP), spot(HALF + 0.3, VERANDA + 0.05), spot(-HALF - 0.3, VERANDA + 0.05)], floor, TILE)
  box('concrete', [-HALF - 0.3, HALF + 0.3], [-0.09, -0.002], [VERANDA - 0.2, VERANDA + 0.05], CONCRETE)
  box('concrete', [-HALF + 2, HALF - 2], [-0.6, -0.16], [VERANDA, VERANDA + 0.42], CONCRETE)

  // the walls. Holes go right through them, and the rooms behind are built
  const hole = (middle: number, wide: number, y0: number, y1: number): Hole => ({ s0: middle - wide / 2, s1: middle + wide / 2, y0: floor + y0, y1: floor + y1 })
  const holes = [...OPEN.map((x) => hole(x, LATTICE.wide, LATTICE.low, LATTICE.high)), ...GLAZED.map((x) => hole(x, WINDOW.wide, WINDOW.low, WINDOW.high)), hole(0, DOOR.wide, 0, DOOR.high)]
  const slid = (by: number, list = holes) => list.map((each) => ({ ...each, s0: each.s0 + by, s1: each.s1 + by })) // a front is the same from both its ends
  const front = wall(spot(HALF, DEEP), spot(-HALF, DEEP))
  const eaves = over(LONG, DEEP) - THICK - 0.06
  pierced(k, 'handmade', front, floor, floor + eaves, slid(HALF), BRICK, { thick: WALL, reveal: PALE })
  const back = wall(spot(-HALF, -DEEP), spot(HALF, -DEEP))
  const high = [-8.4, -4.2, 0, 4.2, 8.4].map((x) => hole(x + HALF, 2.3, 2.15, 3.05))
  const rear = over(SHORT, -DEEP) - THICK - 0.06
  pierced(k, 'handmade', back, floor, floor + rear, high, BRICK, { thick: WALL, reveal: PALE })
  const inner = { out: WALL }
  pierced(k, 'room', wall(spot(-HALF, DEEP), spot(HALF, DEEP)), floor, floor + eaves, slid(HALF), LIME, inner)
  pierced(k, 'room', wall(spot(HALF, -DEEP), spot(-HALF, -DEEP)), floor, floor + rear, high, LIME, inner)
  for (const side of [1, -1]) {
    const W = side > 0 ? wall(spot(HALF, -DEEP), spot(HALF, DEEP)) : wall(spot(-HALF, DEEP), spot(-HALF, -DEEP))
    const s = (z: number) => (side > 0 ? z + DEEP : DEEP - z)
    /** The end wall climbs with both roofs, in and out. */
    const climb = (finish: string, out: number, colour: string, turned: boolean) => {
      for (const [z0, z1, roof] of [[-DEEP, CREST, SHORT], [CREST, DEEP, LONG]] as const) {
        const [p, q] = (side > 0) !== turned ? [z1, z0] : [z0, z1]
        const top = (z: number) => floor + over(roof, z) - THICK - 0.06
        k.quad(finish, W.at(s(p), floor, out), W.at(s(q), floor, out), W.at(s(q), top(q), out), W.at(s(p), top(p), out), colour, [[-s(p), floor], [-s(q), floor], [-s(q), top(q)], [-s(p), top(p)]])
      }
    }
    climb('handmade', 0, BRICK, false)
    climb('room', -WALL, LIME, true)
    k.block('concrete', W, -0.04, W.length + 0.04, floor + PLATE, floor + PLATE + 0.25, 0, 0.045, CONCRETE)
    k.block('fieldstone', W, -0.03, W.length + 0.03, floor - 0.05, floor + 0.46, 0, 0.05, STONE, 'b')
  }
  k.block('concrete', front, -0.04, front.length + 0.04, floor + PLATE, floor + PLATE + 0.25, 0, 0.045, CONCRETE)
  k.block('concrete', back, -0.04, back.length + 0.04, floor + PLATE, floor + PLATE + 0.25, 0, 0.045, CONCRETE)
  k.block('fieldstone', back, 0, back.length, floor - 0.05, floor + 0.46, 0, 0.05, STONE, 'b')
  for (const [s0, s1] of [[0, HALF - 0.95], [HALF + 0.95, 2 * HALF]]) k.block('fieldstone', front, s0, s1, floor, floor + 0.46, 0, 0.05, STONE, 'b')

  // windows of three upright lights in steel, and a door of which one leaf stands open
  for (const middle of GLAZED) {
    const [x0, x1, z] = [middle - WINDOW.wide / 2, middle + WINDOW.wide / 2, DEEP - 0.12]
    for (const x of [x0 + 0.03, x0 + 0.76, x0 + 0.88, x1 - 0.88, x1 - 0.76, x1 - 0.03]) box('painted', [x - 0.03, x + 0.03], [WINDOW.low, WINDOW.high], [z - 0.05, z + 0.03], paint)
    for (const y of [WINDOW.low + 0.03, WINDOW.low + 1.2, WINDOW.high - 0.03]) box('painted', [x0, x1], [y - 0.028, y + 0.028], [z - 0.045, z + 0.025], paint)
    k.quad('glassroof', at(x0, WINDOW.low, z), at(x1, WINDOW.low, z), at(x1, WINDOW.high, z), at(x0, WINDOW.high, z), '#c9d6dc')
    box('concrete', [x0 - 0.1, x1 + 0.1], [WINDOW.low - 0.1, WINDOW.low], [DEEP - 0.1, DEEP + 0.1], CONCRETE)
    // a bench of brick to sit on under the window
    box('handmade', [x0 - 0.3, x1 + 0.3], [0, 0.42], [DEEP, DEEP + 0.42], PALE)
    box('concrete', [x0 - 0.35, x1 + 0.35], [0.42, 0.48], [DEEP, DEEP + 0.47], CONCRETE)
  }
  const leaf = (x0: number, x1: number, z0: number, z1: number) => {
    box('painted', [x0, x1], [0.03, DOOR.high - 0.05], [z0, z1], paint)
    if (x1 - x0 < 0.2) return
    for (const [y0, y1] of [[0.2, 1.05], [1.25, 2.25]]) box('painted', [x0 + 0.13, x1 - 0.13], [y0, y1], [z1, z1 + 0.02], paint)
  }
  leaf(0.02, 0.88, DEEP - 0.16, DEEP - 0.1)
  leaf(-0.88, -0.82, DEEP - 1, DEEP - 0.14)
  for (const x of [-0.9, 0.9]) box('painted', [x - 0.05, x + 0.05], [0, DOOR.high + 0.05], [DEEP - 0.2, DEEP + 0.03], paint)
  box('painted', [-0.95, 0.95], [DOOR.high - 0.05, DOOR.high + 0.05], [DEEP - 0.2, DEEP + 0.03], paint)
  for (const x of high.map(({ s0, s1 }) => (s0 + s1) / 2 - HALF)) {
    const z = -DEEP + 0.14
    k.quad('glassroof', at(x + 1.15, 2.15, z), at(x - 1.15, 2.15, z), at(x - 1.15, 3.05, z), at(x + 1.15, 3.05, z), '#c9d6dc')
    for (const d of [-1.12, -0.38, 0.38, 1.12]) box('painted', [x + d - 0.03, x + d + 0.03], [2.15, 3.05], [z - 0.03, z + 0.03], paint)
  }

  // the open brickwork: every second brick is left out, and light falls through
  const [rows, many] = [24, 6]
  const [tall, pitch] = [(LATTICE.high - LATTICE.low) / rows, LATTICE.wide / (many - 0.37)]
  for (const middle of OPEN) {
    const x0 = middle - LATTICE.wide / 2
    if (!whole) {
      k.quad('openwork', at(x0, LATTICE.low, DEEP - 0.02), at(x0 + LATTICE.wide, LATTICE.low, DEEP - 0.02), at(x0 + LATTICE.wide, LATTICE.high, DEEP - 0.02), at(x0, LATTICE.high, DEEP - 0.02), BRICK, [[0, 0], [LATTICE.wide, 0], [LATTICE.wide, LATTICE.high - LATTICE.low], [0, LATTICE.high - LATTICE.low]])
      continue
    }
    for (let row = 0; row < rows; row++) for (let i = 0; i < many; i++) {
      const from = x0 + (i + (row % 2 ? -0.5 : 0)) * pitch
      const [a, b] = [Math.max(x0, from), Math.min(x0 + LATTICE.wide, from + pitch * 0.63)]
      if (b - a < 0.02) continue
      const colour = ['#a9755a', '#c08863', '#a4634a', '#b87c58', '#8a5544'][Math.floor(random() * 5)]
      const y = LATTICE.low + row * tall
      box('painted', [a, b], [y + 0.006, y + tall], [DEEP - 0.24, DEEP - 0.02 + random() * 0.012], colour)
    }
  }

  // the roof. Under its long blade the mat is lit within the walls and not over the veranda
  const colours = { top: 'ribbed', edge: 'painted', paint, below: MAT }
  const ends = [u - REACH, u + REACH] as const
  const place = ([z, y]: readonly [number, number]) => [v + z, floor + y] as const
  blade(k, ends, place(LONG.low), place(LONG.high), THICK, { ...colours, under: 'woven' })
  blade(k, ends, place(SHORT.high), place(SHORT.low), THICK, { ...colours, under: 'woven' })
  const lit = (from: number, to: number, roof: typeof LONG | typeof SHORT) => {
    const y = (z: number) => over(roof, z) - THICK - 0.012
    k.quad('wovenLit', at(-HALF, y(from), from), at(HALF, y(from), from), at(HALF, y(to), to), at(-HALF, y(to), to), MAT, [[0, from], [2 * HALF, from], [2 * HALF, to], [0, to]])
  }
  lit(CREST, DEEP - WALL, LONG)
  lit(-DEEP + WALL, CREST, SHORT)
  const [foot, head] = [over(LONG, CREST), over(SHORT, CREST) - THICK]
  k.quad('crest', at(-HALF, foot - 0.1, CREST), at(HALF, foot - 0.1, CREST), at(HALF, head, CREST), at(-HALF, head, CREST), '#4f636c')
  for (const side of [-1, 1]) box('painted', [side * HALF - 0.06, side * HALF + 0.06], [foot - 0.1, head], [CREST - 0.06, CREST + 0.06], paint)
  const ribs = detail.corners ? 0.3 : 0
  if (ribs) for (const [low, top] of [[LONG.low, LONG.high], [SHORT.high, SHORT.low]]) for (let x = -REACH + 0.15; x < REACH; x += ribs) {
    const [a, b] = [at(x, low[1], low[0]), at(x, top[1], top[0])]
    const lift = ([p, y, q]: Point, by: number, aside = 0): Point => [p + aside, y + by, q]
    k.quad('ribbed', lift(a, 0, -0.045), lift(a, 0.045, -0.015), lift(b, 0.045, -0.015), lift(b, 0, -0.045), '#737c8c', [[0.1, 0], [0.1, 0], [0.1, 7], [0.1, 7]])
    k.quad('ribbed', lift(a, 0.045, -0.015), lift(a, 0.045, 0.015), lift(b, 0.045, 0.015), lift(b, 0.045, -0.015), '#7b8494', [[0.1, 0], [0.1, 0], [0.1, 7], [0.1, 7]])
    k.quad('ribbed', lift(a, 0.045, 0.015), lift(a, 0, 0.045), lift(b, 0, 0.045), lift(b, 0.045, 0.015), '#737c8c', [[0.1, 0], [0.1, 0], [0.1, 7], [0.1, 7]])
  }

  // posts that fork at their heads, the beam they carry, and the rafters
  const [line, beam] = [VERANDA - 0.4, over(LONG, VERANDA - 0.4) - THICK - 0.1]
  for (let i = 0; i <= 5; i++) {
    const x = -HALF + i * BAY
    box('painted', [x - 0.07, x + 0.07], [0, 1.95], [line - 0.07, line + 0.07], paint)
    box('concrete', [x - 0.14, x + 0.14], [0, 0.12], [line - 0.14, line + 0.14], CONCRETE)
    for (const side of [-1, 1]) if (Math.abs(x + side * 0.9) < REACH) strut(k, 'painted', at(x, 1.9, line), at(x + side * 0.85, beam, line), 0.09, 0.09, paint)
    strut(k, 'painted', at(x, 1.9, line), at(x, over(LONG, line - 1.2) - THICK - 0.08, line - 1.2), 0.08, 0.08, paint)
  }
  strut(k, 'painted', at(-REACH + 0.1, beam, line), at(REACH - 0.1, beam, line), 0.1, 0.16, paint)
  if (whole) for (let x = -HALF - 0.9; x < REACH; x += 2.15) {
    strut(k, 'painted', at(x, over(LONG, DEEP) - THICK - 0.07, DEEP), at(x, over(LONG, LONG.low[0] - 0.45) - THICK - 0.05, LONG.low[0] - 0.45), 0.07, 0.1, '#4b4f57')
    strut(k, 'painted', at(x, over(SHORT, -DEEP) - THICK - 0.07, -DEEP), at(x, over(SHORT, SHORT.low[0] + 0.4) - THICK - 0.05, SHORT.low[0] + 0.4), 0.07, 0.1, '#4b4f57')
  }

  rooms(k, box, at, whole)
}

/** Two classrooms and the way in between them, as one sees them through the holes of the brick, the windows and the open door. */
function rooms(k: Work['k'], box: (finish: string, x: readonly [number, number], y: readonly [number, number], z: readonly [number, number], colour: string, skip?: string) => void, at: (x: number, y: number, z: number) => Point, whole: boolean) {
  const [x1, z1] = [HALF - WALL, DEEP - WALL]
  k.quad('room', at(-x1, 0.005, z1), at(x1, 0.005, z1), at(x1, 0.005, -z1), at(-x1, 0.005, -z1), '#8f5a44')
  k.quad('room', at(-0.9, 0.006, DEEP), at(0.9, 0.006, DEEP), at(0.9, 0.006, z1), at(-0.9, 0.006, z1), '#8f5a44')
  for (const side of [-1, 1]) {
    const x = side * 2.15
    box('room', [x - 0.08, x + 0.08], [0, 4], [-z1, z1], '#b98a63', 'b')
    // a blackboard at the far end of each room, pictures, and lamps in two rows
    const wallEnd = side * (x1 - 0.02)
    box('room', side > 0 ? [wallEnd - 0.05, wallEnd] : [wallEnd, wallEnd + 0.05], [0.9, 2.2], [-1.7, 1.5], '#23352f', '')
    for (const [z, tone] of [[-1.9, '#c98a2c'], [-0.6, '#d9d2c0'], [0.7, '#4f7397'], [1.9, '#a8452f']] as const) box('room', side > 0 ? [x + 0.08, x + 0.1] : [x - 0.1, x - 0.08], [1.3, 1.95], [z - 0.4, z + 0.4], tone)
    for (const z of [-1.2, 1.2]) for (const d of whole ? [3.4, 5.6, 7.8] : [5.6]) {
      box('glowing', [side * d - 0.6, side * d + 0.6], [2.95, 3.02], [z - 0.06, z + 0.06], '#ffd9a6', '')
      if (whole) for (const e of [-0.5, 0.5]) box('room', [side * d + e - 0.01, side * d + e + 0.01], [3.02, 4.1], [z - 0.01, z + 0.01], '#3a3430', 'tb')
    }
    for (const d of whole ? [3.5, 5.2, 6.9, 8.6] : [4.2, 7.4]) for (const z of [-1.3, 1.3]) {
      box('room', [side * d - 0.3, side * d + 0.3], [0.68, 0.73], [z - 0.8, z + 0.8], '#b98d58', '')
      for (const e of [-0.7, 0.7]) box('room', [side * d - 0.25, side * d + 0.25], [0, 0.68], [z + e - 0.03, z + e + 0.03], '#5a4636', 'tb')
      if (whole) box('room', [side * d + 0.5, side * d + 0.8], [0.4, 0.45], [z - 0.75, z + 0.75], '#8d6a42', '')
    }
  }
}

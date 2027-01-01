import type { Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { BOARD, DOORS, EAVES, FLOORS, GABLE, OUTLINE, PAINT, RIDGE, ROUND, SCHOOL, TURRET, WING_GABLE, WING_MIDDLE, WING_RIDGE } from './measures'
import { around, band, chimney, type Flat, gabled, pierced, plate, reveal, rod, Rooms, round } from './parts'

// The school: three storeys of red brick with buff bands, two wings and a middle bay under curly gables, a bell on its ridge, and the
// exchange hall with its price board over the doors.

const { brick: BRICK, stone: STONE, foot: FOOT, slate: SLATE, white: WHITE, iron: IRON, timber: TIMBER } = PAINT
const [SILL, TALL] = [1, 2.6]
const DEEP = 0.3

/** Half of a Flemish gable and its mirror, from its right foot over the crown to its left: a step, a hollow curve, a step and a round head. As on the board. */
function outline(half: number, rise: number, foot: number, steps: number): Flat[] {
  const side: Flat[] = [[1, 0], [1, 0.14], [0.9, 0.14]]
  for (let i = 0; i <= steps; i++) {
    const a = i / steps * Math.PI / 2
    side.push([0.9 - 0.42 * Math.sin(a), 0.6 - 0.4 * Math.cos(a)])
  }
  side.push([0.48, 0.68], [0.36, 0.68])
  for (let i = 0; i < steps; i++) {
    const a = i / steps * Math.PI / 2
    side.push([0.36 * Math.cos(a), 0.68 + 0.32 * Math.sin(a)])
  }
  const right = side.map(([x, y]): Flat => [x * half, foot + y * rise])
  return [...right, [0, foot + rise], ...right.map(([x, y]): Flat => [-x, y]).reverse()]
}

/** A curly gable over a wall, with its stone coping, a ball on its crown and a little spire on each shoulder. */
function gable(k: Kit, W: Wall, s: number, half: number, top: number, hole?: readonly Flat[]) {
  const steps = k.fine ? 9 : 5
  const [THICK, WIDE] = [0.5, 0.35]
  const rise = top - EAVES
  const edge = outline(half, rise, EAVES, steps)
  const inner = outline(half - WIDE, rise - WIDE * 1.15, EAVES, steps)
  plate(k, 'bond', W, s, inner, 0, BRICK, { holes: hole ? [hole] : [] })
  plate(k, 'bond', W, s, inner, -THICK, '#76503f', { back: true })
  band(k, 'ashlar', W, s, edge, inner, -THICK - 0.06, 0.16, STONE, '#a89672')
  const [u, v] = W.spot(s, -THICK / 2 + 0.05)
  k.lathe('ashlar', u, v, [[0.34, top - 0.1], [0.34, top + 0.16], [0.2, top + 0.24], [0.16, top + 0.5], [0.3, top + 0.6], [0.42, top + 0.86], [0.3, top + 1.14], [0, top + 1.24]], STONE, k.fine ? 12 : 7)
  for (const side of [-1, 1]) {
    const [a, b] = W.spot(s - side * (half - 0.28), -THICK / 2 + 0.05)
    const foot = EAVES + rise * 0.14
    k.box('ashlar', [a - 0.36, EAVES - 0.5, b - 0.36], [a + 0.36, foot + 0.34, b + 0.36], STONE, '')
    k.lathe('ashlar', a, b, [[0.34, foot + 0.34], [0.12, foot + 1.25], [0.17, foot + 1.35], [0.1, foot + 1.5], [0, foot + 1.55]], STONE, 6)
  }
}

interface Window { s: number; w: number; floor: number }

/** A schoolroom's window: stone round it, white mullions before its panes, and the room behind. */
function glaze(k: Kit, rooms: Rooms, random: () => number, W: Wall, { s, w, floor }: Window, half: number) {
  const [y0, y1] = [floor + SILL, floor + SILL + TALL]
  const across = w > 3 ? 4 : 2
  reveal(k, W, s, w, y0, y1, 0, DEEP, '#b3a27e')
  rooms.add(W, s, floor, { w, h: TALL, sill: SILL, out: -DEEP + 0.02, across, half, own: random() * 0.999 })
  k.block('ashlar', W, s - w / 2 - 0.18, s + w / 2 + 0.18, y0 - 0.2, y0, -0.05, 0.16, STONE)
  // a flat arch with its keystone
  k.block('ashlar', W, s - w / 2 - 0.22, s + w / 2 + 0.22, y1, y1 + 0.36, -0.02, 0.06, STONE)
  if (!k.fine) return
  k.block('ashlar', W, s - 0.18, s + 0.18, y1 - 0.02, y1 + 0.44, 0, 0.13, '#d2c29e')
  for (const end of [-1, 1]) for (let y = y0; y < y1 - 0.2; y += 0.52) k.block('ashlar', W, s + end * (w / 2 + 0.11) - 0.11, s + end * (w / 2 + 0.11) + 0.11, y, y + 0.27, 0, 0.05, STONE)
  for (let i = 1; i < across; i++) k.block('painted', W, s - w / 2 + i * w / across - 0.055, s - w / 2 + i * w / across + 0.055, y0, y1, -DEEP, -DEEP + 0.11, WHITE, 'tb')
  k.block('painted', W, s - w / 2, s + w / 2, y0 + TALL * 0.62 - 0.05, y0 + TALL * 0.62 + 0.06, -DEEP, -DEEP + 0.09, WHITE)
}

/** One storey-high wall of the school with its windows. */
function front(k: Kit, rooms: Rooms, random: () => number, W: Wall, windows: readonly Window[], half?: number) {
  pierced(k, 'bond', W, 1, EAVES, windows.map(({ s, w, floor }) => ({ s, w, y0: floor + SILL, y1: floor + SILL + TALL })), BRICK)
  for (const each of windows) glaze(k, rooms, random, W, each, half ?? each.w / 2 + 1)
}

/** The doors of the exchange hall, six tall leaves in iron, all lit; three broad steps; the price board with a roof of its own; and the round window over it. */
function hall(k: Kit, rooms: Rooms, W: Wall, live: boolean) {
  const middle = W.length / 2
  const top = 1 + DOORS.high
  pierced(k, 'bond', W, 1, EAVES, [{ s: middle, w: DOORS.wide, y0: 1, y1: top }], BRICK)
  reveal(k, W, middle, DOORS.wide, 1, top, 0, 0.45, '#b3a27e')
  rooms.add(W, middle, 1, { w: DOORS.wide, h: DOORS.high, sill: 0, out: -0.42, across: 6, half: 7.1, high: 4.1, own: 0.31, kind: 1 })
  for (let i = 0; i <= 6; i++) k.block('iron', W, middle - DOORS.wide / 2 + i * 1.5 - 0.05, middle - DOORS.wide / 2 + i * 1.5 + 0.05, 1, top, -0.45, -0.27, IRON, 'tb')
  for (const y of [1.02, 1 + DOORS.high * 0.74, top - 0.1]) k.block('iron', W, middle - 4.5, middle + 4.5, y, y + 0.1, -0.45, -0.3, IRON)
  if (k.fine) for (let i = 0; i < 6; i++) k.block('gilt', W, middle - 4.5 + (i + (i % 2 ? 0.14 : 0.86)) * 1.5 - 0.025, middle - 4.5 + (i + (i % 2 ? 0.14 : 0.86)) * 1.5 + 0.025, 1.9, 2.7, -0.4, -0.2, '#b08d57')
  // stone piers on both sides, and the lintel over them
  for (const side of [-1, 1]) {
    k.block('ashlar', W, middle + side * 4.95 - 0.45, middle + side * 4.95 + 0.45, 0, top, -0.1, 0.26, STONE)
    k.block('ashlar', W, middle + side * 4.95 - 0.55, middle + side * 4.95 + 0.55, top - 0.22, top, -0.1, 0.36, STONE)
  }
  k.block('ashlar', W, middle - 5.6, middle + 5.6, top, top + 0.62, -0.1, 0.34, STONE)
  k.block('ashlar', W, middle - 5.8, middle + 5.8, top + 0.62, top + 0.82, -0.1, 0.52, '#d2c29e')
  for (let i = 0; i < 3; i++) k.block('ashlar', W, middle - 5.2 - i * 0.28, middle + 5.2 + i * 0.28, -0.3, 0.76 - i * 0.25, -0.2, 0.55 + i * 0.5, '#b9ad94')
  // the board
  const { wide, foot, high } = BOARD
  const [a, b, face] = [middle - wide / 2, middle + wide / 2, 0.24]
  k.quad(live ? 'live prices' : 'prices', W.at(b - 0.3, foot + 0.3, face + 0.01), W.at(a + 0.3, foot + 0.3, face + 0.01), W.at(a + 0.3, foot + high - 0.3, face + 0.01), W.at(b - 0.3, foot + high - 0.3, face + 0.01), '#2a2138', [[0, 0], [wide - 0.6, 0], [wide - 0.6, high - 0.6], [0, high - 0.6]])
  for (const [s0, s1, y0, y1] of [[a, b, foot, foot + 0.3], [a, b, foot + high - 0.3, foot + high], [a, a + 0.3, foot + 0.3, foot + high - 0.3], [b - 0.3, b, foot + 0.3, foot + high - 0.3]]) k.block('boards', W, s0, s1, y0, y1, 0, face + 0.14, TIMBER)
  const roof = foot + high
  k.quad('slate', W.at(b + 0.35, roof + 0.02, 1.15), W.at(a - 0.35, roof + 0.02, 1.15), W.at(a - 0.35, roof + 0.66, 0), W.at(b + 0.35, roof + 0.66, 0), SLATE)
  k.quad('boards', W.at(b + 0.35, roof + 0.58, 0), W.at(a - 0.35, roof + 0.58, 0), W.at(a - 0.35, roof - 0.08, 1.15), W.at(b + 0.35, roof - 0.08, 1.15), '#7a5535')
  k.quad('boards', W.at(b + 0.35, roof - 0.1, 1.15), W.at(a - 0.35, roof - 0.1, 1.15), W.at(a - 0.35, roof + 0.04, 1.15), W.at(b + 0.35, roof + 0.04, 1.15), TIMBER)
  for (const s of [a - 0.35, b + 0.35]) for (const way of [1, -1]) {
    const [p, q, r] = [W.at(s, roof - 0.1, 1.15), W.at(s, roof - 0.1, 0), W.at(s, roof + 0.66, 0)]
    if (way > 0) k.tri('boards', p, q, r, TIMBER)
    else k.tri('boards', q, p, r, TIMBER)
  }
  for (let i = 0; i < 5; i++) { // brackets that carry it
    const s = a + 0.15 + i * (wide - 0.3) / 4
    if (i % 4 === 0) rod(k, 'boards', W.at(s, roof - 1, 0.1), W.at(s, roof, 1), 0.07, TIMBER)
  }
  k.block('lit', W, a + 0.5, b - 0.5, roof - 0.1, roof - 0.04, 0.72, 0.82, '#c9772e')
  // the gable, with its great round window of four panes
  const N = k.fine ? 28 : 16
  const ring = round(0, ROUND.y, ROUND.radius, N)
  gable(k, W, middle, SCHOOL.bay, GABLE, ring.slice(0, -1).reverse())
  band(k, 'ashlar', W, middle, round(0, ROUND.y, ROUND.radius + 0.42, N), ring, -0.3, 0.14, '#d2c29e', '#a89672')
  rooms.add(W, middle, ROUND.y - 2, { w: ROUND.radius * 2, h: ROUND.radius * 2, sill: 2 - ROUND.radius, out: -0.3, across: 2, half: 3, high: 4.4, own: 0.12 })
  k.block('painted', W, middle - 0.07, middle + 0.07, ROUND.y - 1.6, ROUND.y + 1.6, -0.3, -0.16, WHITE, 'tb')
  k.block('painted', W, middle - 1.6, middle + 1.6, ROUND.y - 0.07, ROUND.y + 0.07, -0.3, -0.16, WHITE)
}

/** The bell in its white turret, astride the ridge. */
function turret(k: Kit, [u, v]: Spot) {
  const box = (half: number, y0: number, y1: number, colour: string, finish = 'ashlar', skip = '') => k.box(finish, [u - half, y0, v - half], [u + half, y1, v + half], colour, skip)
  box(1.35, 16.5, 20.9, STONE)
  box(1.5, 20.9, 21.15, '#d2c29e')
  box(1.25, 21.15, 21.5, WHITE, 'painted')
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    k.box('painted', [u + a * 1.05 - 0.15, 21.5, v + b * 1.05 - 0.15], [u + a * 1.05 + 0.15, 25, v + b * 1.05 + 0.15], WHITE)
    for (const [p, q] of [[1, 0], [0, 1]]) rod(k, 'painted', [u + a * 1.05 - a * p * 0.1, 24.1, v + b * 1.05 - b * q * 0.1], [u + a * 1.05 - a * p * 0.95, 25, v + b * 1.05 - b * q * 0.95], 0.08, WHITE)
  }
  for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { // a low rail between the posts
    rod(k, 'painted', [u + a * 1.05, 22.2, v + b * 1.05], [u + c * 1.05, 22.2, v + d * 1.05], 0.05, WHITE)
    for (let i = 1; i < 6; i++) rod(k, 'painted', [u + (a + (c - a) * i / 6) * 1.05, 21.5, v + (b + (d - b) * i / 6) * 1.05], [u + (a + (c - a) * i / 6) * 1.05, 22.2, v + (b + (d - b) * i / 6) * 1.05], 0.03, WHITE, 3)
  }
  rod(k, 'boards', [u - 1, 24.55, v], [u + 1, 24.55, v], 0.1, TIMBER)
  k.lathe('gilt', u, v, [[0.66, 22.75], [0.6, 22.85], [0.47, 23.15], [0.4, 23.7], [0.28, 24.05], [0.08, 24.2], [0.06, 24.5]], '#b08a4a', k.fine ? 14 : 8)
  k.lathe('iron', u, v, [[0.02, 22.55], [0.11, 22.65], [0.02, 22.8]], IRON, 6)
  box(1.45, 25, 25.3, WHITE, 'painted')
  box(1.62, 25.3, 25.5, '#d2c29e')
  // a slate spire that sweeps out at its foot
  const ring = (half: number, y: number) => [[u - half, y, v + half], [u + half, y, v + half], [u + half, y, v - half], [u - half, y, v - half]] as const
  const levels = [[1.75, 25.5], [1.15, 26.5], [0.62, 28.1], [0.06, 30]] as const
  for (let i = 0; i + 1 < levels.length; i++) {
    const [low, high] = [ring(levels[i][0], levels[i][1]), ring(levels[i + 1][0], levels[i + 1][1])]
    for (let j = 0; j < 4; j++) k.quad('slate', low[j], low[(j + 1) % 4], high[(j + 1) % 4], high[j], SLATE)
  }
  k.lathe('iron', u, v, [[0.05, 29.9], [0.04, 30.25], [0.13, 30.35], [0.04, 30.46], [0.02, 31]], IRON, 6)
  for (const [a, b] of [[1, 0], [0, 1]]) rod(k, 'iron', [u - a * 0.35, 30.6, v - b * 0.35], [u + a * 0.35, 30.6, v + b * 0.35], 0.02, IRON, 3)
}

export function school(work: Work) {
  const { k, to, random, detail } = work
  const rooms = new Rooms()
  k.group = 'own school'
  const { end, back, front: face, inner, wing, bay, hall: out } = SCHOOL
  const walls = around(OUTLINE)
  const all = (spots: readonly number[], w: number) => FLOORS.flatMap((floor) => spots.map((s): Window => ({ s, w, floor })))
  walls.forEach((W, i) => {
    if (i === 4) return hall(k, rooms, W, detail.mirror !== false)
    const middle = W.length / 2
    const windows = i === 0 || i === 8 ? all([middle], 4) : i === 2 || i === 6 ? all([middle], 3.4) : i === 9 || i === 11 ? all([2.1, middle, W.length - 2.1], 2) : i === 10 ? [...all([end - WING_MIDDLE, end + WING_MIDDLE], 4), ...all([-9.6, -4.8, 0, 4.8, 9.6].map((u) => u + end), 3.2)] : []
    front(k, rooms, random, W, windows, i === 9 || i === 11 ? 1.9 : undefined)
  })
  // the stone foot, bands at every floor, and the moulding under the eaves
  k.sweep('ashlar', OUTLINE, [[0.16, -0.5], [0.16, 0.78], [0.06, 1], [0, 1.02]], FOOT)
  for (const y of [FLOORS[1] - 0.2, FLOORS[2] - 0.2]) k.sweep('ashlar', OUTLINE, [[0, y - 0.04], [0.13, y], [0.15, y + 0.34], [0, y + 0.42]], STONE)
  k.sweep('ashlar', OUTLINE, [[0, EAVES - 0.5], [0.1, EAVES - 0.42], [0.16, EAVES - 0.16], [0.3, EAVES - 0.06], [0.3, EAVES + 0.06], [0, EAVES + 0.1]], STONE)
  // piers of brick at the corners of wings and bay
  for (const [n, W] of [[0, walls[0]], [8, walls[8]], [4, walls[4]]] as const) for (const s of [0, W.length - (n === 4 ? 0.9 : 0.8)]) k.block('bond', W, s, s + (n === 4 ? 0.9 : 0.8), 1, EAVES - 0.5, 0, 0.11, '#8c5f4d', 't')

  for (const side of [-1, 1]) {
    const W = walls[side > 0 ? 0 : 8]
    gable(k, W, W.length / 2, (end - inner) / 2, WING_GABLE)
    const U = side * WING_MIDDLE
    const north = wall([U - 3.75, back], [U + 3.75, back])
    gable(k, north, 3.75, 3.75, WING_GABLE)
    // a small lit window in the gable, under a stone hood
    rooms.add(W, W.length / 2, EAVES + 0.3, { w: 1.3, h: 1.7, sill: 1, out: 0.03, across: 2, half: 1.6, own: 0.2 + side * 0.06 })
    for (const [s0, s1, y0, y1] of [[-0.95, -0.65, 1.1, 3.1], [0.65, 0.95, 1.1, 3.1], [-1.15, 1.15, 3, 3.35], [-1.1, 1.1, 1.08, 1.3]]) k.block('ashlar', W, W.length / 2 + s0, W.length / 2 + s1, EAVES + y0, EAVES + y1, 0, y0 > 2 ? 0.24 : 0.12, STONE)
    gabled(k, 'slate', [U - 3.75, back + 0.5, U + 3.75, wing - 0.5], EAVES, WING_RIDGE, 'v', SLATE, { ends: 0.02, over: 0.4 })
    k.box('ashlar', [U - 0.15, WING_RIDGE - 0.12, back + 0.5], [U + 0.15, WING_RIDGE + 0.12, wing - 0.5], STONE)
    for (const u of [side * (inner + 0.95), side * (end - 0.95)]) chimney(k, [u, -5.6], [1, 1.5], EAVES - 0.2, EAVES + 6, { along: false })
    for (const [u, v] of [[side * (inner - 0.16), face + 0.14], [side * (bay + 0.16), face + 0.14]] as const) { // rainwater pipes with their heads
      k.lathe('iron', u, v, [[0.07, 0], [0.07, EAVES - 0.9]], IRON, 6)
      k.box('iron', [u - 0.2, EAVES - 0.95, v - 0.13], [u + 0.2, EAVES - 0.45, v + 0.16], IRON, '')
      if (k.fine) for (const y of [2.5, 5, 7.5, 10]) k.box('iron', [u - 0.12, y, v - 0.13], [u + 0.12, y + 0.1, v + 0.09], IRON, '')
    }
  }
  // the long roof, its ends lost in those of the wings, and that of the bay, which runs into it
  const [n, s, m, E, hip] = [back - 0.35, face + 0.35, (back + face) / 2, EAVES - 0.3, 14]
  k.quad('slate', [-hip - 5, E, s], [hip + 5, E, s], [hip, RIDGE, m], [-hip, RIDGE, m], SLATE)
  k.quad('slate', [hip + 5, E, n], [-hip - 5, E, n], [-hip, RIDGE, m], [hip, RIDGE, m], SLATE)
  for (const side of [-1, 1]) k.tri('slate', [side * (hip + 5), E, side * 5.35 + m], [side * (hip + 5), E, -side * 5.35 + m], [side * hip, RIDGE, m], SLATE)
  k.box('ashlar', [-hip, RIDGE - 0.12, m - 0.16], [hip, RIDGE + 0.14, m + 0.16], STONE)
  k.quad('slate', [bay + 0.3, EAVES - 0.1, out - 0.5], [bay + 0.3, EAVES - 0.1, m], [0, RIDGE, m], [0, RIDGE, out - 0.5], SLATE)
  k.quad('slate', [-bay - 0.3, EAVES - 0.1, m], [-bay - 0.3, EAVES - 0.1, out - 0.5], [0, RIDGE, out - 0.5], [0, RIDGE, m], SLATE)
  k.box('ashlar', [-0.16, RIDGE - 0.12, m], [0.16, RIDGE + 0.14, out - 0.5], STONE)
  turret(k, TURRET)
  rooms.put(to, 'own school rooms')
}

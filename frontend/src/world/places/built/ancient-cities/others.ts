import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { Mason, pointed, square, tone, walls } from './mason'
import { C, from, ROAD } from './measures'
import { spire, tower } from './temple'

// The temples of the plain: nobody knows them one by one but for five on the skyline. Four kinds stand here, near ones in all their mouldings
// and far ones in a few dozen faces.

type Sort = 'cube' | 'bell' | 'steps' | 'stump'
const SORTS: readonly Sort[] = ['cube', 'bell', 'steps', 'stump']

/** A flame gable over a door, for small temples: one plate and a dark arch. */
function smallDoor(m: Mason, W: ReturnType<typeof wall>, s: number, half: number, foot: number, top: number, fine: boolean) {
  const arch = pointed(s, half, foot, top, fine ? 4 : 2)
  if (fine) {
    const r = half * 2.1
    const head = top + half * 0.4
    m.plate('x', W, [[s - r, foot], [s + r, foot], [s + r, head], [s + r * 1.25, head + half * 1.1], [s + r * 0.72, head + half * 0.9], [s + r * 0.7, head + half * 1.9], [s + r * 0.3, head + half * 1.7], [s, head + half * 3.2], [s - r * 0.3, head + half * 1.7], [s - r * 0.7, head + half * 1.9], [s - r * 0.72, head + half * 0.9], [s - r * 1.25, head + half * 1.1], [s - r, head]], 0, 0.25, '#b08c6c', { hole: arch, open: true })
  }
  m.faces('x', arch.map(([a, y]): Point => W.at(a, y, 0.03)), arch.slice(2).map((_, i) => [0, arch.length - 1 - i, arch.length - 2 - i]), C.black)
}

function small(sort: Sort, fine: boolean) {
  const m = new Mason()
  const sides = fine ? 12 : 6
  const step = (half: number, y0: number, y1: number, colour: string = C.brick) => {
    m.sweep('x', square(half), fine ? [[0.16, y0], [0.16, y0 + (y1 - y0) * 0.14], [0, y0 + (y1 - y0) * 0.2], [0, y0 + (y1 - y0) * 0.78], [0.24, y0 + (y1 - y0) * 0.9], [0.24, y1], [0, y1]] : [[0, y0], [0.12, y1]], colour)
    m.cap('x', square(half + (fine ? 0.02 : 0.12)), y1, C.fresh)
  }
  if (sort === 'cube') {
    step(4.6, -1.5, 0.7)
    step(4, 0.7, 5.6)
    // its porch, to the south
    const porch: Spot[] = [[1.9, 3.9], [1.9, 6.6], [-1.9, 6.6], [-1.9, 3.9]]
    m.sweep('x', porch, fine ? [[0.14, -1], [0.14, 0.9], [0, 1.1], [0, 4.1], [0.2, 4.3], [0.2, 4.6]] : [[0, -1], [0, 4.6]], C.brick, { closed: false })
    m.cap('x', offset(porch, 0.2, false), 4.6, C.brick)
    const W = wall(porch[1], porch[2])
    smallDoor(m, W, W.length / 2, 0.8, 0.5, 3.5, fine)
    if (fine) for (const [i, side] of walls(4).entries()) if (i !== 2) smallDoor(m, side, side.length / 2, 0.55, 1.4, 3.6, true)
    if (fine) for (const [half, y] of [[3.4, 5.6], [2.8, 6.5], [2.2, 7.4]]) step(half, y, y + 0.9)
    else step(2.8, 5.6, 8.3)
    if (fine) for (const [half, y] of [[3.7, 5.6], [3.1, 6.5]]) for (const [u, v] of square(half)) m.put([u, y, v], 0, 1, () => m.lathe('x', 0, 0, [[0.3, 0], [0.3, 0.5], [0.16, 0.8], [0, 1.5]], '#b08a68', 5))
    if (!fine) m.lathe('x', 0, 0, [[2.1, 8.3], [1.9, 10], [1, 11.8], [0.8, 12.2], [0, 15.4]], '#b0825f', 6)
    else {
      tower(m, 8.3, 11.8, 1.6, 0.85, 7, false, 'x', '#b0825f')
      spire(m, 11.7, 15.4, 0.75, 5, sides, 'x', '#b58f6b')
    }
  } else if (sort === 'bell') {
    for (const [half, y0, y1] of [[4.6, -1.5, 1.3], [3.8, 1.3, 2.4], [3.1, 2.4, 3.4]]) step(half, y0, y1)
    m.lathe('x', 0, 0, fine
      ? [[2.9, 3.4], [2.9, 3.8], [2.6, 3.9], [2.7, 4.2], [2.45, 4.4], [2.3, 5.2], [2.1, 6], [1.8, 6.5], [1.2, 6.9], [1.3, 7.05], [1.05, 7.2], [1.1, 7.45], [0.85, 7.6], [0.9, 7.85], [0.66, 8], [0.7, 8.25], [0.48, 8.4], [0.5, 8.6], [0.28, 8.9], [0.36, 9.4], [0.12, 9.9], [0, 11.2]]
      : [[2.9, 3.4], [2.5, 4.3], [2.1, 6], [1.2, 6.9], [0.5, 8.5], [0, 11.2]], '#a8765a', fine ? 16 : 7)
    if (fine) for (const [half, y] of [[4.2, 1.3], [3.45, 2.4]]) for (const [u, v] of square(half)) m.put([u, y, v], 0, 1, () => m.lathe('x', 0, 0, [[0.32, 0], [0.32, 0.5], [0.18, 0.8], [0, 1.6]], '#b08a68', 5))
  } else if (sort === 'steps') {
    step(3.6, -1.5, 0.5)
    step(3.1, 0.5, 4.4)
    for (const [i, side] of walls(3.1).entries()) if (fine || i === 2) smallDoor(m, side, side.length / 2, i === 2 ? 0.75 : 0.5, 0.8, 3, fine)
    step(2.5, 4.4, 5.3)
    step(1.9, 5.3, 6.1)
    if (!fine) m.lathe('x', 0, 0, [[2, 6.1], [1.8, 7.8], [0.9, 9.6], [0.7, 9.9], [0, 12.2]], '#a8765a', 6)
    else {
      tower(m, 6.1, 9.6, 1.55, 0.75, 7, false, 'x', '#a8765a')
      spire(m, 9.5, 12.2, 0.66, 4, sides, 'x', '#b08a68')
    }
  } else {
    // what is left of one: a lump of brick, its corners gone, steeper on one side
    const [rows, n] = fine ? [9, 18] : [4, 8]
    const random = chance(31)
    const worn = Array.from({ length: rows * n }, () => random())
    m.net('x', rows, n, (i, j) => {
      const [t, a] = [i / (rows - 1), (j + 0.5) / n * 6.283]
      const box = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))
      const r = i === rows - 1 ? 0.2 : (3.6 * box ** (1 - t * 0.5) * (1 - t * 0.42) + (worn[i * n + j] - 0.5) * 0.9) * (1 - 0.1 * Math.sin(a * 2 + t))
      return [Math.sin(a) * r, -1 + t * 6.6 + (i ? (worn[i * n + (j * 7) % n] - 0.5) * 0.7 : 0) - Math.sin(a) * t * 0.9, Math.cos(a) * r]
    }, (i, j) => tone(C.brick, 0.75 + worn[(i * n + j * 3) % worn.length] * 0.4), { loop: true })
    if (fine) m.put([0, 0, 0], 0, 1, () => m.faces('x', pointed(0, 0.8, 0, 2.4, 4).map(([s, y]): Point => [-s, y, 3.75]), pointed(0, 0.8, 0, 2.4, 4).slice(2).map((_, i, all) => [0, all.length + 1 - i, all.length - i]), C.black))
  }
  return m.shape()
}

/** Those within a few hundred metres: how far, at what bearing, of what kind, how large, and which way turned. */
const NEAR: readonly (readonly [metres: number, bearing: number, sort: Sort, size: number, turn: number])[] = [
  [178, 298, 'bell', 0.9, 0.1], [214, 310, 'cube', 1, 1.6], [236, 331, 'steps', 0.95, 0.2], [170, 342, 'steps', 0.8, 0.1], [262, 322, 'bell', 1.25, 0], [300, 302, 'cube', 1.15, 1.7], [318, 345, 'cube', 1.05, 0.1], [292, 288, 'stump', 1, 0.5], [206, 356, 'stump', 0.9, 1],
  [352, 315, 'bell', 1, 0.3], [382, 334, 'cube', 1.3, 1.5], [262, 8, 'bell', 1, 0.1], [330, 18, 'cube', 0.9, 0.2], [190, 32, 'steps', 0.85, 1.6], [290, 44, 'bell', 0.95, 0], [210, 88, 'cube', 0.9, 4.7], [345, 96, 'steps', 1.1, 0.2],
  [300, 150, 'bell', 1, 0], [330, 128, 'stump', 1, 0.3], [318, 172, 'cube', 1, 0.2], [180, 222, 'steps', 0.9, 1.5], [246, 236, 'cube', 1.1, 1.6], [340, 226, 'bell', 1.1, 0], [200, 262, 'bell', 0.8, 0.1], [330, 262, 'cube', 0.95, 1.6], [398, 250, 'steps', 1, 0],
]
export const NEIGHBOURS: readonly { at: Spot; sort: Sort; size: number; turn: number }[] = NEAR.map(([metres, bearing, sort, size, turn]) => ({ at: from(metres, bearing), sort, size, turn }))

/** Every far one: thicker in the west and north, towards the old town and the river, in loose clusters, every tenth twice as high. */
function scattered(most: number): { at: Spot; sort: Sort; size: number; turn: number }[] {
  const random = chance(4446)
  const found: { at: Spot; sort: Sort; size: number; turn: number }[] = []
  const clusters = Array.from({ length: 46 }, () => [470 + random() ** 1.5 * 3300, 225 + random() * 200 + (random() < 0.25 ? 130 : 0)] as const)
  for (let i = 0; i < 9000 && found.length < most; i++) {
    const [r, a] = clusters[Math.floor(random() * clusters.length)]
    const spread = 40 + r * 0.09
    const [cu, cv] = random() < 0.78 ? from(r, a) : from(440 + random() ** 1.4 * 3400, random() * 360)
    const [u, v] = [cu + (random() + random() - 1) * spread * 2, cv + (random() + random() - 1) * spread * 2]
    if (Math.hypot(u, v) < 425 || Math.abs(u - ROAD) < 16 || found.some(({ at: [p, q] }) => Math.hypot(p - u, q - v) < 24)) continue
    const along = from(1, 140)
    if (u * along[0] + v * along[1] > 0 && Math.abs(u * along[1] - v * along[0]) < 34) continue // the way the journey comes in
    const t = random()
    const size = (0.7 + random() * 0.6) * (found.length % 10 === 4 ? 2 : 1)
    found.push({ at: [u, v], sort: t < 0.4 ? 'cube' : t < 0.68 ? 'bell' : t < 0.94 ? 'steps' : 'stump', size, turn: Math.round(random() * 4) * Math.PI / 2 + (random() - 0.5) * 0.3 })
  }
  return found
}

/** A great temple of the skyline, of two storeys: half its breadth, how high its parts are, and the colours of its walls and its crown. */
interface Great { at: Spot; turn?: number; wide: number; low: number; upper: number; high: number; tip: number; wall: string; crown: string; porch: number }
function great(m: Mason, { at, whole }: Work, { at: [u, v], turn = 0, wide, low, upper, high, tip, wall: colour, crown, porch }: Great) {
  const y = at(u, v)
  m.put([u, y, v], turn, 1, () => {
    const finish = 'plain'
    const level = (half: number, y0: number, y1: number, holes = 0) => {
      m.sweep(finish, square(half), [[0.8, y0], [0, y0 + 1.5], [0, y1 - 1.4], [1, y1 - 0.5], [1, y1], [0, y1]], colour, { dim: [0.65, 0.9, 1, 0.9, 1.1, 1] })
      m.cap(finish, square(half), y1, colour)
      if (whole) for (const W of walls(half)) for (let i = 0; i < holes; i++) {
        const s = W.length * (i + 0.5) / holes
        m.faces(finish, pointed(s, 1, y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.72, 2).map(([a, h]): Point => W.at(a, h, 0.06)), [[0, 7, 6], [0, 6, 5], [0, 5, 4], [0, 4, 3], [0, 3, 2], [0, 2, 1]].filter((face) => face.every((n) => n < 7)), C.black)
      }
    }
    level(wide, -3, low, 5)
    for (const W of walls(wide)) {
      const s = W.length / 2
      m.block(finish, W, s - porch, s + porch, -3, low * 0.94, -1, porch * 0.8, colour)
      m.plate(finish, W, pointed(s, porch * 0.8, low * 0.7, low * 1.5, 3), 0, porch * 0.85, crown)
      m.faces(finish, pointed(s, porch * 0.34, 1, low * 0.66, 2).map(([a, h]): Point => W.at(a, h, porch * 0.85)), [[0, 6, 5], [0, 5, 4], [0, 4, 3], [0, 3, 2], [0, 2, 1]], C.black)
    }
    const step = (upper - low) / 3
    for (let i = 0; i < 3; i++) level(wide * (0.86 - 0.12 * i), low + step * i, low + step * (i + 1))
    const body = wide * 0.5
    const roof = upper + (high - upper) * 0.52
    level(body, upper, roof, 3)
    for (let i = 0; i < 3; i++) level(body * (0.84 - 0.14 * i), roof + (high - roof) * i / 3, roof + (high - roof) * (i + 1) / 3)
    if (whole) for (const [half, h] of [[wide * 0.95, low], [wide * 0.72, low + step * 2], [body * 0.94, roof]]) for (const [a, b] of square(half)) m.put([a, h, b], 0, 1, () => m.lathe(finish, 0, 0, [[1, 0], [0.9, 2], [0.5, 3], [0, 5.5]], crown, 5))
    const neck = high + (tip - high) * 0.55
    tower(m, high, neck, body * 0.44, body * 0.2, whole ? 7 : 3, false, finish, crown)
    spire(m, neck, tip, body * 0.18, whole ? 4 : 2, whole ? 8 : 5, finish, crown)
  })
}

/** Those that everybody knows, in their own places and colours: 0.9 to 2.2 km away. */
function skyline(work: Work) {
  const { at, to } = work
  const m = new Mason()
  m.group = 'skyline temples'
  great(m, work, { at: from(1950, 283), wide: 30, low: 15, upper: 24, high: 45, tip: 64, wall: '#c9bda8', crown: '#d2c6b0', porch: 8 }) // Thatbyinnyu, the tallest
  great(m, work, { at: from(1500, 295), wide: 27, low: 12, upper: 20, high: 30, tip: 52, wall: '#dcd6ca', crown: '#d0a44e', porch: 8 }) // Ananda, white under gold
  great(m, work, { at: from(1500, 353), wide: 22, low: 11, upper: 18, high: 33, tip: 47, wall: C.brick, crown: '#a87f60', porch: 6 }) // Htilominlo
  // Dhammayangyi: the largest of all, and blunt, for nobody finished its tower
  const [du, dv] = from(900, 250)
  m.put([du, at(du, dv), dv], 0, 1, () => {
    const brown = '#8a5742'
    for (const W of walls(39)) {
      m.block('plain', W, 30, 48, -3, 13, -1, 9, brown)
      m.plate('plain', W, pointed(39, 7, 10, 20, 3), 0, 9.2, brown)
      m.faces('plain', pointed(39, 2.4, 1, 9.5, 2).map(([a, h]): Point => W.at(a, h, 9.3)), [[0, 6, 5], [0, 5, 4], [0, 4, 3], [0, 3, 2], [0, 2, 1]], C.black)
    }
    for (const [half, y0, y1] of [[39, -3, 14], [34, 14, 19], [29.5, 19, 24], [25, 24, 29], [20.5, 29, 33.5], [16, 33.5, 38], [11.5, 38, 42], [6, 42, 45]]) {
      m.sweep('plain', square(half), [[0.5, y0], [0, y0 + 1], [0, y1 - 1.6], [0.9, y1 - 0.7], [0.9, y1], [0, y1]], brown, { dim: [0.6, 0.85, 1, 1.12, 1.2, 1] })
      m.cap('plain', square(half), y1, brown)
    }
  })
  // Dhammayazika, a gold bell on terraces of brick, in the south
  const [zu, zv] = from(2200, 174)
  m.put([zu, at(zu, zv), zv], 0, 1, () => {
    for (const [r, y0, y1] of [[32, -3, 7], [26, 7, 12], [21, 12, 17]]) m.lathe('plain', 0, 0, [[r, y0], [r, y1], [r - 6, y1]], C.brick, 5)
    m.lathe('leaf', 0, 0, [[15, 17], [14, 22], [12, 32], [8, 37], [5, 42], [2, 51], [0, 60]], C.gold, 14)
  })
  m.setDown(to, { casts: false })
}

/** The larger one to the east-north-east, a long hall before a square shrine. */
function larger(work: Work) {
  const m = new Mason()
  m.group = 'own larger neighbour'
  const [u, v] = from(253, 65)
  m.put([u, work.at(u, v), v], 0, 1, () => {
    for (const [wide, deep, cu, top] of [[9.5, 9.5, -8, 7.5], [9, 6.5, 8.5, 6]] as const) {
      const ring = square(wide, deep, cu)
      m.sweep('torn', ring, [[0.5, -1.5], [0.5, 1], [0, 1.4], [0, top - 1], [0.5, top - 0.4], [0.5, top], [-0.4, top]], C.brick)
      m.cap('brickwork', offset(ring, 0.1), top, C.brick)
    }
    for (const [i, W] of walls(9, 6.5, 8.5).entries()) if (i < 3) smallDoor(m, W, W.length / 2, 1.1, 0.5, 4.4, true)
    for (const W of walls(9.5, 9.5, -8)) smallDoor(m, W, W.length / 2, 1, 0.5, 4.2, true)
    m.put([-8, 0, 0], 0, 1, () => {
      for (const [half, y] of [[8, 7.5], [6.4, 9], [4.8, 10.5]]) {
        m.sweep('brickwork', square(half), [[0, y], [0, y + 1.1], [0.3, y + 1.3], [0.3, y + 1.5], [-0.1, y + 1.5]], C.brick)
        m.cap('brickwork', square(half), y + 1.5, C.brick)
      }
      tower(m, 12, 18, 2.9, 1.5, 8, false)
      spire(m, 18, 24, 1.3, 6, 10)
    })
  })
  // the faces that smallDoor makes have no finish of their own
  m.setDown(work.to, { finish: 'torn' })
}

export function others(work: Work) {
  const { to, at, detail, whole } = work
  const random = chance(99)
  const about = { frame: 'building', receives: true } as const
  const hue = (): Color => {
    const t = random()
    // most are brick, some still pale with stucco, and a few were whitewashed by those who pray there
    return t < 0.08 ? new Color(1.6, 1.85, 2) : t < 0.3 ? new Color(1.35, 1.45, 1.45) : new Color(0.9 + random() * 0.3, 0.86 + random() * 0.26, 0.82 + random() * 0.26)
  }
  const stand = ({ at: [u, v], size, turn }: (typeof NEIGHBOURS)[number], high = 1): Stand => ({ at: [u, at(u, v), v], turn, size: [size, size * high, size], colour: hue() })
  const far = scattered(detail.corners ? 400 : whole ? 300 : detail.shadows ? 130 : 60)
  for (const sort of SORTS) {
    const close = (each: (typeof NEIGHBOURS)[number]) => whole && Math.hypot(...each.at) < (detail.corners ? 400 : 285)
    for (const fine of [true, false]) to.crowd(to.shape(`${sort} ${fine ? 'near' : 'far'}`, () => small(sort, fine)), NEIGHBOURS.filter((each) => each.sort === sort && close(each) === fine).map((each) => stand(each)), { ...about, name: `own neighbours ${sort}`, finish: 'torn', casts: true })
    const plain = to.shape(`${sort} far`, () => small(sort, false))
    to.crowd(plain, far.filter((each) => each.sort === sort).map((each) => stand(each, 0.9 + random() * 0.3)), { ...about, name: `temples of the plain ${sort}`, finish: 'plain' })
  }
  larger(work)
  skyline(work)

}

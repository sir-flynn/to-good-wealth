import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import { Clay } from './clay'
import { type Posed, person, Soft } from './figures'
import { type Cut, type Guest, guest } from './guest'
import { BAND, behind, BLOCKS, CREAM, CU, CV, LIP, LOWER, MIDDLE, NOTCH, OURS, PLUM, RED, RING, type Tier, TREAD, UPPER } from './measures'
import { bar, type Stage } from './stage'

const SEAT = 0.5
/** Half an aisle, in metres, and how high the sheets stand that carry the people. */
const [AISLE, TALL] = [0.62, 1.85]
const [STEP, RISER, PALE, DARK, WHITE] = ['#77736f', '#5f5b59', '#b9b4ab', '#191a1e', '#e6e4de']

/** An opening to the stairs behind: the aisle it stands on, its first row and how many rows it takes. */
interface Mouth { aisle: number; row: number; rows: number }
const mouthsOf = (row: number, rows: number, first: number): Mouth[] => RING.flatMap((_, aisle) => (aisle % 2 === first ? [{ aisle, row, rows }] : []))

/** The seated crowd, sheet by sheet: see the finish `crowd`. */
class Crowd {
  private readonly all: Record<'position' | 'normal' | 'seat' | 'tone', number[]> = { position: [], normal: [], seat: [], tone: [] }
  private readonly index: number[] = []
  sheet(corners: readonly Point[], normal: Point, seats: readonly (readonly [number, number, number, number])[], tone: readonly number[]) {
    const from = this.all.position.length / 3
    this.index.push(from, from + 1, from + 2, from, from + 2, from + 3)
    for (const i of [0, 1, 2, 3]) {
      this.all.position.push(...corners[i])
      this.all.normal.push(...normal)
      this.all.seat.push(...seats[i])
      this.all.tone.push(...tone)
    }
  }
  shape() { return shapeOf({ position: values(this.all.position, 3), normal: values(this.all.normal, 3), seat: values(this.all.seat, 4), tone: values(this.all.tone, 4) }, this.index) }
}

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const over = ([u, y, v]: Point, by: number): Point => [u, y + by, v]
const reach = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Who sits in a block: the ends belong to the two sides, and the long stands are mixed. */
const creamOf = (block: number) => {
  const { out } = RING[block]
  const u = out[0]
  return u > 0.8 ? 0.94 : u < -0.8 ? 0.04 : 0.5 + u * 0.35
}

/** One tier: its steps, its aisles, the openings in it, and everybody who sits there. */
const SITS: Posed[] = [
  { hips: [0, 0.5, -0.04], lean: 0.12, feet: [[-0.13, 0.05, 0.36], [0.13, 0.05, 0.32]], hands: [[-0.17, 0.66, 0.34], [0.17, 0.66, 0.34]] },
  { hips: [0, 0.5, -0.02], lean: 0.42, feet: [[-0.13, 0.05, 0.34], [0.13, 0.05, 0.38]], hands: [[-0.08, 0.96, 0.44], [0.08, 0.96, 0.44]], look: [8, 14] },
  { hands: [[-0.34, 1.85, 0.16], [0.36, 1.8, 0.2]], elbows: [[-1, 0, 0.3], [1, 0, 0.3]] },
  { hands: [[-0.06, 1.24, 0.34], [0.06, 1.24, 0.34]], elbows: [[-1, -0.6, 0], [1, -0.6, 0]], look: [-10, 0] },
]
const COATS = ['#23283a', '#4a2360', '#5d6270', '#8c2a2a', '#c9bb9c', '#2f4a66', '#1d1e22', '#6a5a48', '#3e5243', '#55306b']
const SKIN = ['#c98f6c', '#8a5a3e', '#d8a888', '#5c3a28', '#a8714f']
/** The blocks beside the box are so near that its people are made in the round: how many blocks either way, and how many rows of the middle tier. */
const roundRows = ({ detail, whole }: Stage, block: number) => (!whole ? (detail.shadows && block === OURS ? 1 : 0) : Math.abs(block - OURS) > 1 ? 0 : detail.corners ? 3 : 2)
/** Those in the last rows right under our rail are seen from three metres away, and are made as our guests are. */
const closeRows = ({ detail }: Stage) => (detail.corners ? 2 : 1)
const [CUTS, TOPS]: [Cut[], Guest['top'][]] = [['short', 'tail', 'curls', 'short', 'long', 'bald', 'bob', 'short'], ['puffer', 'denim', 'jumper', 'coat', 'hoodie', 'jumper', 'coat', 'shirt']]
const HAIRS = ['#1d1612', '#7a4a2a', '#241a14', '#8f8b85', '#4c3626', '#6d6a66', '#a87c4a', '#3a2a20']
const CLOSE = ['#2b3a55', '#47597a', '#4a2360', '#2c2e33', '#5a5f58', '#c4b797', '#6a3034', '#3e5876']
const CHEERS: Pick<Guest, 'hands' | 'elbows' | 'grips' | 'look' | 'shout'>[] = [
  { hands: [[-0.34, 1.9, 0.14], [0.37, 1.86, 0.18]], elbows: [[-1, 0, 0.3], [1, 0, 0.3]], grips: [{ curl: 0.08, palm: [0, 0, 1] }, { curl: 0.08, palm: [0, 0, 1] }], shout: true },
  { hands: [[-0.07, 1.3, 0.33], [0.07, 1.3, 0.33]], elbows: [[-1, -0.6, 0], [1, -0.6, 0]], grips: [{ curl: 0.1, way: [0.3, 1, 0.1] }, { curl: 0.1, way: [-0.3, 1, 0.1] }], look: [-10, 0] },
  { hands: [[-0.3, 0.9, 0.05], [0.33, 1.98, 0.08]], elbows: [[-0.4, 0, -1], [1, 0, 0]], grips: [{ curl: 0.4 }, { curl: 1, palm: [0, 0, -1] }], look: [8, 4], shout: true },
  { hands: [[-0.16, 1.5, 0.2], [0.16, 1.5, 0.2]], elbows: [[-1, -0.5, 0.2], [1, -0.5, 0.2]], grips: [{ curl: 0.3, way: [0.5, 1, 0], palm: [0, 0, -1] }, { curl: 0.3, way: [-0.5, 1, 0], palm: [0, 0, -1] }], look: [0, 2] },
]

/** People and tip-up seats in the rows nearest to the box. */
function neighboursInSeats(stage: Stage) {
  const { whole } = stage
  const KINDS = 20
  const random = chance(1872)
  const shapes = Array.from({ length: KINDS }, (_, i) => () => {
    const s = new Soft()
    const colours = [PLUM, CREAM] as const
    person(s, { top: COATS[i % COATS.length], legs: i % 3 ? '#23262e' : '#3a4256', skin: SKIN[i * 3 % 5], hair: ['#1b1512', '#3a2a20', '#7a5a38', '#241a14', '#4c3626', '#2b2320', '#77726b'][i % 7], long: i % 5 === 1, ...(i % 4 === 2 && { scarf: colours }) }, SITS[i % SITS.length], 6)
    return s.shape()
  })
  const seat = () => {
    const s = new Soft()
    s.block([-0.22, 0.38, -0.3], [0.22, 0.84, -0.24], RED)
    s.block([-0.2, 0.4, -0.23], [0.2, 0.78, -0.16], '#a51218')
    s.block([-0.03, 0, -0.28], [0.03, 0.4, -0.22], '#3a3c42')
    return s.shape()
  }
  const near = Array.from({ length: CUTS.length }, (_, i) => () => {
    const clay = new Clay()
    guest(clay, { top: TOPS[i], colour: CLOSE[i], legs: '#272a33', skin: SKIN[i * 3 % 5], hair: HAIRS[i], cut: CUTS[i], seed: i * 9 + 4, ...CHEERS[i % CHEERS.length], ...(i === 3 && { hat: 'cap' as const }), ...(i === 5 && { hat: 'bobble' as const, hatColour: PLUM }), ...(i % 3 === 0 && { scarf: i ? 'both' as const : 'back' as const }) }, { by: stage.detail.corners ? 3 : whole ? 3.5 : 4.2, face: 1.2, most: stage.detail.corners ? 0.066 : 0.072, legs: 2.2 })
    return clay.shape()
  })
  const close: Stand[][] = near.map(() => [])
  const stands: Stand[][] = Array.from({ length: KINDS }, () => [])
  const seats: Stand[] = []
  for (let block = OURS - 1; block <= OURS + 1; block++) for (let n = 0, most = roundRows(stage, block); n < most; n++) {
    const row = MIDDLE.rows - 1 - n
    const [a, b] = [behind(block, MIDDLE.deep + (row + 0.55) * TREAD, MIDDLE.y + row * MIDDLE.rise), behind(block + 1, MIDDLE.deep + (row + 0.55) * TREAD, MIDDLE.y + row * MIDDLE.rise)]
    const wide = reach(a, b)
    const count = Math.round((wide - 2 * AISLE) / SEAT)
    const mouth = row >= 1 && row < 8
    for (let i = 0; i < count; i++) {
      const along = AISLE + (i + 0.5) * SEAT
      const end = along < wide / 2 ? block : block + 1
      if (mouth && end % 2 === 1 && Math.min(along, wide - along) < 2) continue
      const [u, y, v] = mix(a, b, along / wide)
      const here = { at: [u, y + stage.floor, v] as const, turn: Math.PI + (random() - 0.5) * 0.3, size: 0.95 + random() * 0.1 }
      const sits = random() < 0.66
      const kind = Math.floor(random() * KINDS)
      const nearby = block === OURS && n < closeRows(stage)
      if (!whole && (i % 2 || Math.abs(along - wide / 2) > 5)) continue // on a phone only those in the picture
      if (sits && nearby) close[(i * 3 + n * 5) % close.length].push(here)
      else if (sits) stands[kind].push(here)
      if (!sits || SITS[kind % SITS.length].hips) seats.push({ ...here, turn: Math.PI, size: 1 })
    }
  }
  const about = { frame: 'building', finish: 'skin', receives: false } as const
  close.forEach((list, i) => { if (list.length) stage.to.crowd(stage.to.shape(`close by ${i}`, near[i]), list, { ...about, finish: 'cloth', receives: true, name: 'fans close by' }) })
  stands.forEach((list, i) => stage.to.crowd(stage.to.shape(`neighbour ${i}`, shapes[i]), list, { ...about, name: 'fans' }))
  stage.to.crowd(stage.to.shape('tip-up seat', seat), seats, { ...about, name: 'fans seats' })
}

/** How full a block is: some are packed, and in some the red of the seats shows. */
const fullOf = (block: number, full: number) => full * (0.78 + 0.3 * Math.abs(Math.sin(block * 2.4 + full * 9)))

function tier(stage: Stage, steps: Kit, crowd: Crowd, { deep, y, rows, rise }: Tier, mouths: Mouth[], seed: number, { full = 0.78, light = [1, 1], skip = () => 0, made = () => 0 }: { full?: number; light?: readonly [number, number]; skip?: (block: number) => number; /** How many of its last rows have people in the round. */ made?: (block: number) => number } = {}) {
  const at = (block: number, row: number, along = 0, up = 0) => behind(block, deep + row * TREAD, y + Math.floor(row) * rise + up, along)
  const close = stage.detail.mouldings ? 1 : stage.detail.shadows ? 2 : 4
  const few = !stage.detail.shadows
  const plain = !stage.detail.mouldings
  for (let block = 0; block < BLOCKS; block++) {
    const first = skip(block)
    const ends = [0, 1].map((end) => mouths.find(({ aisle }) => aisle === (block + end) % BLOCKS))
    const long = reach(at(block, 0), at(block + 1, 0))
    const cream = creamOf(block)
    for (let row = first; row < rows; row++) {
      const [a, b] = [at(block, row), at(block + 1, row)]
      const [c, d] = [behind(block + 1, deep + (row + 1) * TREAD, b[1]), behind(block, deep + (row + 1) * TREAD, a[1])]
      if (!plain) {
        steps.quad('concrete', d, c, b, a, STEP)
        steps.quad('concrete', over(b, -rise), over(a, -rise), a, b, RISER)
      }
      if (row >= rows - made(block)) continue
      // the sheet along the row, between its aisles, and clear of any opening
      const wide = reach(a, b)
      const gap = ends.map((mouth) => (mouth && row >= mouth.row - 1 && row < mouth.row + mouth.rows ? 2 : AISLE) / wide)
      const [from, to] = [gap[0], 1 - gap[1]]
      const n = Math.round((to - from) * wide / SEAT)
      const [p, q] = [mix(a, b, from), mix(a, b, to)].map((point): Point => {
        const { out } = RING[block]
        return [point[0] + out[0] * TREAD * 0.5, point[1], point[2] + out[1] * TREAD * 0.5]
      })
      const { out } = RING[block]
      const near = light[0] + (light[1] - light[0]) * row / rows
      const number = seed + block * 64
      crowd.sheet([q, p, over(p, TALL), over(q, TALL)], [-out[0] * 0.75, 0.66, -out[1] * 0.75], [[number + n, row + 0.5, 0, 0], [number, row + 0.5, 0, 0], [number, row + 0.5, TALL, 0], [number + n, row + 0.5, TALL, 0]], [near, cream, fullOf(block, full), rise])
    }
    if (plain) { // one slope in place of all the steps, which nobody can tell apart behind so many people
      const [a, b, c, d] = [at(block, first), at(block + 1, first), behind(block + 1, deep + rows * TREAD, y + rows * rise), behind(block, deep + rows * TREAD, y + rows * rise)]
      steps.quad('concrete', d, c, b, a, RISER)
    }
    // and sheets that run up the tier, through every seat or every other
    const seats = Math.round((1 - 2 * AISLE / long) * long / SEAT)
    const last = rows - made(block)
    if (few && RING[block].out[1] < 0.5) continue // from so far away nobody sees them edge on
    for (let n = 0; n < seats; n += close) {
      const along = (AISLE + (n + 0.5) * SEAT) / long
      const side = along < 0.5 ? ends[0] : ends[1]
      const shut = side && Math.min(along, 1 - along) * long < 2.1 ? side : null
      for (const [r0, r1] of shut ? [[first, Math.min(last, shut.row - 1)], [shut.row + shut.rows, last]] : [[first, last]]) {
        if (r1 <= r0) continue
        const foot = (row: number): Point => { const [u, , v] = behind(block, deep + row * TREAD, 0, along); return [u, y + row * rise, v] }
        const [p, q] = [foot(r0), foot(r1)]
        const number = seed + block * 64 + n + 0.5
        const { out } = RING[block]
        crowd.sheet([p, q, over(q, TALL - rise), over(p, TALL - rise)], [-out[0] * 0.6, 0.8, -out[1] * 0.6], [[number, r0, 0, 1], [number, r1, 0, 1], [number, r1, TALL - rise, 1], [number, r0, TALL - rise, 1]], [light[0] + (light[1] - light[0]) * (r0 + r1) / 2 / rows, cream, fullOf(block, full), rise])
      }
    }
  }
  // the stairs between the blocks: two steps to a row, drawn on one slope over the edges of the rows
  for (let i = 0; i < BLOCKS; i++) {
    const first = Math.max(skip(i), skip((i + BLOCKS - 1) % BLOCKS))
    const { out } = RING[i]
    const wide = tierWide(i)
    const edge = (row: number, side: number): Point => {
      const [u, , v] = behind(i, deep + row * TREAD, 0)
      return [u + out[1] * side * wide, y + row * rise + 0.05, v - out[0] * side * wide]
    }
    steps.quad('boards', edge(first, 1), edge(first, -1), edge(rows, -1), edge(rows, 1), PALE, [[0, first * 0.38], [1, first * 0.38], [1, rows * 0.38], [0, rows * 0.38]])
  }
  for (const mouth of mouths) opening(steps, { deep, y, rows, rise }, mouth, !few)
}
const tierWide = (_: number) => AISLE - 0.04

/** A way in from the stairs behind: a dark doorway under a slab, with white rails round it. */
function opening(k: Kit, { deep, y, rise }: Tier, { aisle, row, rows }: Mouth, rails: boolean) {
  const { out } = RING[aisle]
  const at = (back: number, side: number, h: number): Point => {
    const [u, , v] = behind(aisle, deep + back * TREAD, 0)
    return [u + out[1] * side, h, v - out[0] * side]
  }
  const [low, high, half] = [y + row * rise, y + (row + rows) * rise, 1.7]
  const [front, back] = [row + 0.05, row + rows]
  const head = Math.max(high, low + 2.35)
  k.quad('skin', at(front + 0.5, half - 0.25, low), at(front + 0.5, -half + 0.25, low), at(front + 0.5, -half + 0.25, head - 0.3), at(front + 0.5, half - 0.25, head - 0.3), DARK)
  for (const side of [-1, 1]) {
    const [inner, outer] = [side * (half - 0.25), side * half]
    const face = [at(front, outer, low - 0.4), at(front, inner, low - 0.4), at(front, inner, head), at(front, outer, head)]
    if (side > 0) k.quad('painted', face[0], face[1], face[2], face[3], PALE)
    else k.quad('painted', face[1], face[0], face[3], face[2], PALE)
    const wall = [at(front, outer, low - 0.4), at(back, outer, high), at(back, outer, head + 0.02), at(front, outer, head)]
    if (!rails) continue
    if (side > 0) k.quad('painted', wall[1], wall[0], wall[3], wall[2], PALE)
    else k.quad('painted', wall[0], wall[1], wall[2], wall[3], PALE)
    if (!rails) continue
    bar(k, 'skin', at(front, outer, head + 1), at(back, outer, head + 1), 0.035, WHITE, 3)
    for (const t of [front, back]) bar(k, 'skin', at(t, outer, head), at(t, outer, head + 1), 0.035, WHITE, 3)
  }
  k.quad('painted', at(front, half - 0.25, head - 0.32), at(front, -half + 0.25, head - 0.32), at(front, -half + 0.25, head), at(front, half - 0.25, head), PALE)
  k.quad('painted', at(front, half, head), at(front, -half, head), at(back, -half, head), at(back, half, head), '#4d4a48')
  for (const h of rails ? [0.5, 1] : [1]) bar(k, 'skin', at(front, -half, head + h), at(front, half, head + h), 0.035, WHITE, 3)
}

/** A strip all round that faces the pitch, or up, or down. */
type Edge = readonly [deep: number, y: number]
function strip(k: Kit, finish: string, [d0, y0]: Edge, [d1, y1]: Edge, colour: string | ((block: number) => string), leave: (block: number) => boolean = () => false, cut = 1) {
  let run = 0
  for (let block = 0; block < BLOCKS; block++) {
    const long = reach(behind(block, d0, 0), behind(block + 1, d0, 0))
    run += long
    if (leave(block)) continue
    for (let n = 0; n < cut; n++) {
      const [s, t] = [n / cut, (n + 1) / cut]
      k.quad(finish, behind(block, d0, y0, t), behind(block, d0, y0, s || 1e-9), behind(block, d1, y1, s || 1e-9), behind(block, d1, y1, t), typeof colour === 'string' ? colour : colour(block), [[run - long * (1 - t), 0], [run - long * (1 - s), 0], [run - long * (1 - s), Math.hypot(d1 - d0, y1 - y0)], [run - long * (1 - t), Math.hypot(d1 - d0, y1 - y0)]])
    }
  }
}

/** The box of honour over the lower tier in the north, where cups are lifted, and the long flight that leads up to it. */
function honour(k: Kit, people: Crowd) {
  const at = (u: number, deep: number, y: number): Point => [CU + u, y, CV - 47.5 - deep]
  const [front, back, half, floor] = [12.6, MIDDLE.deep - 0.35, 10, MIDDLE.y - 1.3]
  const face = (a: Point, b: Point, c: Point, d: Point, colour: string, finish = 'painted') => k.quad(finish, a, b, c, d, colour)
  face(at(-half, front, floor - 1.4), at(half, front, floor - 1.4), at(half, front, floor + 1), at(-half, front, floor + 1), '#7a1216')
  face(at(-half, front - 0.02, floor + 0.86), at(half, front - 0.02, floor + 0.86), at(half, front - 0.02, floor + 1.02), at(-half, front - 0.02, floor + 1.02), '#d2b070')
  face(at(-half, front, floor), at(half, front, floor), at(half, back + 1, floor), at(-half, back + 1, floor), STEP)
  for (const s of [-1, 1]) {
    const side = [at(s * half, front, floor - 1.4), at(s * half, back, floor - 1.4), at(s * half, back, floor + 1), at(s * half, front, floor + 1)]
    if (s > 0) face(side[0], side[1], side[2], side[3], '#8a8c92')
    else face(side[1], side[0], side[3], side[2], '#8a8c92')
  }
  for (const [row, deep] of [[0, front + 0.9], [1, front + 1.9]]) {
    const [a, b] = [at(-half + 0.5, deep, floor + row * 0.2), at(half - 0.5, deep, floor + row * 0.2)]
    people.sheet([a, b, over(b, TALL), over(a, TALL)], [0, 0.66, 0.75], [[50000, row + 0.5, 0, 0], [50024, row + 0.5, 0, 0], [50024, row + 0.5, TALL, 0], [50000, row + 0.5, TALL, 0]], [1, 0.4, 0.95, 0])
  }
  for (const s of [-1, 1]) { // up from the grass on either side
    const [u0, u1] = [s * 6.8 - 1.5, s * 6.8 + 1.5]
    const line = (deep: number) => LOWER.y + deep / TREAD * LOWER.rise + 0.07
    k.quad('boards', at(u0, -0.6, 1), at(u1, -0.6, 1), at(u1, front, line(front)), at(u0, front, line(front)), '#c9c4ba', [[0, 0], [1, 0], [1, 6], [0, 6]])
    for (const u of [u0, u1]) {
      bar(k, 'skin', at(u, 0, line(0) + 1), at(u, front, line(front) + 1), 0.05, WHITE, 4)
      for (let i = 0; i <= 6; i++) { const d = front * i / 6; bar(k, 'skin', at(u, d, line(d)), at(u, d, line(d) + 1), 0.035, WHITE, 3) }
    }
  }
}

/** The three tiers with the rings of rooms between them. */
export function bowl(stage: Stage) {
  const low = stage.kit('own stands', { casts: false })
  const people = new Crowd()
  const { k } = low
  tier(stage, k, people, LOWER, mouthsOf(11, 8, 0), 1000, { light: [1, 0.8] })
  tier(stage, k, people, MIDDLE, mouthsOf(2, 6, 1), 9000, { light: [1, 0.85], full: 0.6, made: (block) => roundRows(stage, block) })
  tier(stage, k, people, UPPER, mouthsOf(8, 4, 0), 17000, { light: [1, 0.75], full: 0.68, skip: (block) => (block === OURS ? NOTCH : 0) })

  const ours = (block: number) => block === OURS
  // the wall before the front row, and the dark recess behind the lower tier with its rooms
  strip(k, 'painted', [-0.6, 0], [-0.6, 2.3], '#3a3d44')
  strip(k, 'painted', [-0.6, 2.3], [0, 2.3], '#8b8f96')
  const back = LOWER.deep + LOWER.rows * TREAD
  const top = LOWER.y + LOWER.rows * LOWER.rise
  strip(k, 'lounge', [back + 0.9, top], [back + 0.9, MIDDLE.y - 0.9], (block) => (block % 5 === 2 ? '#8b93a8' : '#b89a78'))
  strip(k, 'painted', [back, top], [back + 0.9, top], STEP)
  // the front of the middle tier, with its thin ribbon of light, and its underside
  const front = (d: number, y0: number, y1: number, leave?: (block: number) => boolean) => {
    strip(k, 'painted', [d, y0], [d, y1], '#3d4047', leave)
    strip(k, 'lit', [d - 0.03, y0 + 0.55], [d - 0.03, y0 + 0.72], '#b9c6dd', leave)
    strip(k, 'painted', [d, y1], [d + 0.35, y1], '#8b8f96', leave)
  }
  front(MIDDLE.deep - 0.35, MIDDLE.y - 1.3, MIDDLE.y + 0.75)
  strip(k, 'painted', [back + 0.9, MIDDLE.y - 1.3], [MIDDLE.deep - 0.35, MIDDLE.y - 1.3], '#25272c')
  strip(k, 'painted', [BAND.deep, MIDDLE.y + MIDDLE.rows * MIDDLE.rise - 0.5], [BAND.deep, BAND.floor - 0.3], '#4a4d55', ours)
  // the ring of boxes: a balcony with two rows before each, and a room behind its glass
  strip(k, 'painted', [BAND.deep, BAND.floor - 0.35], [BAND.deep, BAND.floor + 0.85], '#33363d', ours)
  strip(k, 'concrete', [BAND.deep, BAND.floor], [BAND.glass, BAND.floor], STEP, ours)
  strip(k, 'lounge', [BAND.glass, BAND.floor], [BAND.glass, BAND.top - 0.5], (block) => (block % 4 ? '#ffffff' : '#c9c2cf'), ours)
  strip(k, 'painted', [BAND.glass, BAND.top - 0.5], [BAND.glass, BAND.top], DARK, ours)
  strip(k, 'painted', [BAND.glass, BAND.top], [BAND.deep, BAND.top], '#2c2e34', ours)
  front(BAND.deep - 0.3, BAND.top, UPPER.y + 0.75, ours)
  for (let block = 0; block < BLOCKS; block++) {
    if (ours(block)) continue
    const { out } = RING[block]
    for (const [row, d] of [[0, 25.3], [1, 26.2]]) {
      const [a, b] = [behind(block, d, BAND.floor + row * 0.2, 0.05), behind(block, d, BAND.floor + row * 0.2, 0.95)]
      const n = Math.round(reach(a, b) / 0.7)
      const s = 40000 + block * 64
      people.sheet([b, a, over(a, TALL), over(b, TALL)], [-out[0] * 0.75, 0.66, -out[1] * 0.75], [[s + n, row + 0.5, 0, 0], [s, row + 0.5, 0, 0], [s, row + 0.5, TALL, 0], [s + n, row + 0.5, TALL, 0]], [0.8, creamOf(block), 0.6, 0])
    }
    // the walls between one box and the next
    const fin = (y: number, d: number) => behind(block, d, y)
    k.quad('painted', fin(BAND.floor, BAND.deep), fin(BAND.floor, BAND.glass), fin(BAND.top, BAND.glass), fin(BAND.top, BAND.deep + 1.6), '#4a4d55')
    k.quad('painted', fin(BAND.floor, BAND.glass), fin(BAND.floor, BAND.deep), fin(BAND.top, BAND.deep + 1.6), fin(BAND.top, BAND.glass), '#4a4d55')
  }
  // behind the last row: a low wall, over which the sky is seen under the roof
  const [end, crest] = [UPPER.deep + UPPER.rows * TREAD, UPPER.y + UPPER.rows * UPPER.rise]
  strip(k, 'painted', [end, crest - 0.8], [end, crest + 1.15], '#6d6f76')
  strip(k, 'painted', [end, crest + 1.15], [end + 0.4, crest + 1.15], '#8b8f96')
  // closed at the two ends, or the feet of the arch would be a white scribble between the seats and the roof
  strip(k, 'painted', [end + 3, crest], [end + 3, LIP.y + 1.5], '#565b63', (block) => Math.abs(RING[block].out[0]) < 0.3)
  strip(k, 'concrete', [back, 4.25], [84, 4.25], '#55524f') // the floor of the halls behind, which is crossed on the way in
  honour(k, people)
  neighboursInSeats(stage)
  low.done()
  stage.add(people.shape(), { name: 'crowd', finish: 'crowd', receives: false })
}

import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import type { Work } from '../kind'
import { BANK, bearing, EDGE, finely, SEA } from './measures'
import { type At, Solid } from './Solid'

// What everybody knows who knows the town: the cathedral's spire, the town hall's open tower, the customs house and its shed, the silos, the
// white flats across the water, and the trams that run under the deck. Heights and directions as seen from the library.

const [BRICK, COPPER] = ['#9c4f3a', '#7fa893']
interface Town extends Work { walls: Mass; roofs: Mass }
/** A box's corners turned by so many degrees about its middle, clockwise from above. */
const turnedBox = ([u, v]: Spot, long: number, deep: number, turn: number): Spot[] => {
  const [c, s] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)]
  return rect(-long / 2, -deep / 2, long / 2, deep / 2).map(([x, z]): Spot => [u + x * c - z * s, v + x * s + z * c])
}
function block({ walls, roofs }: Town, ring: readonly Spot[], base: number, storeys: number, storey: number, colour: string, { bay = 3.2, flat = '#8f8c86' as string | null, own = 5, foot = 3 } = {}) {
  const top = base + storeys * storey
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    walls.wall(a, b, base - foot, base, top + (flat ? 0.6 : 0), colour, [long / Math.max(1, Math.round(long / bay)), storey, storeys, own + i])
  })
  if (flat) roofs.cap(ring, top, flat)
  return top
}
/** A pitched roof over a box whose first side is long. */
function ridge(s: Solid, ring: readonly Spot[], y: number, high: number, finish: string, colour: string, gable: string | null, over = 0.5) {
  const [a, b, c, d] = offset(ring, over)
  const at = ([u, v]: Spot, h: number): At => [u, h, v]
  const mid = (p: Spot, q: Spot, t = 0.5): Spot => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
  let [e, w] = [mid(b, c), mid(a, d)]
  if (!gable) [e, w] = [mid(e, w, 0.2), mid(w, e, 0.2)]
  const slope = Math.hypot(high, Math.hypot(b[0] - c[0], b[1] - c[1]) / 2)
  const long = Math.hypot(a[0] - b[0], a[1] - b[1])
  const marks: [number, number][] = [[0, 0], [long, 0], [long, slope], [0, slope]]
  s.sheet(finish, [at(b, y), at(a, y), at(w, y + high), at(e, y + high)], marks, colour)
  s.sheet(finish, [at(d, y), at(c, y), at(e, y + high), at(w, y + high)], marks, colour)
  for (const [p, q, top] of [[c, b, e], [a, d, w]] as const) s.sheet(gable ? 'brick' : finish, [at(p, y), at(q, y), at(top, y + high)], [[0, y], [9, y], [4.5, y + high]], gable ?? colour)
}

/** A slim green spire on a tower of brick, over long roofs. */
function cathedral(work: Town, s: Solid) {
  const [u, v] = bearing(330, 435)
  const y = work.at(u, v)
  const nave = turnedBox([u + 30, v], 56, 22, 0)
  block(work, nave, y, 2, 10.5, BRICK, { bay: 5.6, flat: null })
  ridge(s, nave, y + 21, 15, 'seamed', COPPER, BRICK)
  const aisle = turnedBox([u + 42, v], 20, 46, 0)
  block(work, aisle, y, 2, 9.5, BRICK, { bay: 5, flat: null })
  ridge(s, turnedBox([u + 42, v], 46, 20, 90), y + 19, 13, 'seamed', COPPER, BRICK)
  const tower = turnedBox([u - 3, v], 13, 13, 0)
  block(work, tower, y, 5, 8.4, '#a5573f', { bay: 4.3, flat: null })
  const top = y + 42
  for (const [du, dv] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) { // four gables with a clock on each
    const [p, q] = [u - 3 + du * 6.6, v + dv * 6.6]
    const [a, b]: At[] = [[p + dv * 6.5, top, q - du * 6.5], [p - dv * 6.5, top, q + du * 6.5]]
    s.face('brick', [b, a, [p, top + 8, q]], BRICK)
    s.face('gilt', Array.from({ length: 10 }, (_, i): At => [p + du * 0.2 - dv * Math.cos(i / 10 * 6.283) * 1.7, top - 1.4 + Math.sin(i / 10 * 6.283) * 1.7, q + dv * 0.2 + du * Math.cos(i / 10 * 6.283) * 1.7]), '#c9a557')
  }
  s.lathe('seamed', [u - 3, v], [[8.2, top + 0.5], [4.6, top + 9], [2.9, top + 20], [0.05, y + 96]], COPPER, 8)
}

/** Pale stone, long and low, and a tower in an open frame with a clock on every side. */
function townHall(work: Town, s: Solid) {
  const [u, v] = bearing(262, 655)
  const y = work.at(u, v)
  const grey = '#b9bab4'
  const body = turnedBox([u - 18, v + 34], 22, 92, 0)
  block(work, body, y, 5, 4, grey, { bay: 3.4, flat: '#7fa08f' })
  block(work, turnedBox([u - 20, v - 18], 40, 18, 0), y, 4, 4, grey, { bay: 3.4, flat: '#7fa08f' })
  const half = 5
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box('ashlar', [u + a * half - 0.75, y, v + b * half - 0.75], [u + a * half + 0.75, y + 60, v + b * half + 0.75], '#c3c4be')
  block(work, turnedBox([u, v], 8.6, 8.6, 0), y, 9, 4, grey, { bay: 2.9, flat: '#90938f' })
  for (let h = 5; h <= 60; h += 5.5) {
    for (const side of [-1, 1]) {
      s.box('ashlar', [u - half, y + h - 0.35, v + side * half - 0.4], [u + half, y + h + 0.35, v + side * half + 0.4], '#c3c4be', '')
      s.box('ashlar', [u + side * half - 0.4, y + h - 0.35, v - half], [u + side * half + 0.4, y + h + 0.35, v + half], '#c3c4be', '')
    }
  }
  for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    s.face('painted', Array.from({ length: 20 }, (_, i): At => {
      const t = i / 20 * 2 * Math.PI
      return [u + p * 6 + q * Math.cos(t) * 3.4, y + 46 + Math.sin(t) * 3.4, v + q * 6 - p * Math.cos(t) * 3.4]
    }), '#e6e6de')
    for (const [long, t] of [[2.8, 0.52], [1.9, -0.4]]) s.pipe('iron', [[u + p * 6.15, y + 46, v + q * 6.15], [u + p * 6.15 + q * Math.cos(t) * long, y + 46 + Math.sin(t) * long, v + q * 6.15 - p * Math.cos(t) * long]], 0.2, '#2a2a28', 4)
  }
}

/** The long shed of the customs on its quay, and their house beyond it with one square tower and two round ones. */
function customs(work: Town, s: Solid) {
  const shed = turnedBox(bearing(337.5, 166), 44, 15, 84)
  block(work, shed, 0, 1, 6, BRICK, { bay: 4, flat: null })
  ridge(s, shed, 6, 4.2, 'seamed', '#93b5a2', BRICK, 1)
  const [u, v] = bearing(343, 262)
  const main = turnedBox([u, v], 32, 17, 90)
  block(work, main, 0, 3, 4.6, BRICK, { bay: 3.6, flat: null })
  ridge(s, main, 13.8, 7, 'slate', '#555b61', null)
  const [a, b, c] = [main[0], main[1], main[2]]
  for (const [p, q] of [b, c]) {
    s.lathe('brick', [p, q], [[3.3, -1], [3.3, 17.5], [3.7, 17.6], [3.7, 18.3]], BRICK, 14)
    s.lathe('slate', [p, q], [[4, 18.3], [2.2, 23], [0.05, 29.5]], '#4d5359', 14)
  }
  const tower = turnedBox(a, 7.6, 7.6, 0)
  block(work, tower, 0, 6, 4.2, '#a5573f', { bay: 2.6, flat: null })
  const ring = offset(tower, 0.5)
  ring.forEach(([p, q], i) => {
    const [m, n] = ring[(i + 1) % 4]
    s.sheet('slate', [[m, 25.2, n], [p, 25.2, q], [a[0], 39, a[1]]], [[8, 0], [0, 0], [4, 14]], '#4d5359')
  })
}

/** South over the river: pale silos in a row with small roofs, and the bridge. */
function south(work: Town, s: Solid) {
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const [u, v] = [122 + i * 9.4, 141 + j * 9.4]
    s.lathe('concrete', [u, v], [[4.6, -0.5], [4.6, 41]], i % 2 ? '#d6d3c8' : '#cecbc0', 16)
    s.lathe('lead', [u, v], [[4.9, 41], [4.9, 41.5], [0.2, 43.2]], '#8d8f8d', 16)
  }
  block(work, rect(118, 134, 128, 146), 0, 11, 4.2, '#d6d3c8', { bay: 3.3 })
  const house = rect(139, 141.5, 166, 150)
  block(work, house, 41, 1, 3.4, '#c9c6bb', { bay: 3, flat: null, foot: 0 })
  ridge(s, house, 44.4, 2.2, 'lead', '#8d8f8d', '#c9c6bb')
  // the road and the trams cross the river on one low bridge
  const [y, x0, x1] = [0.05, -119, -97]
  s.box('concrete', [x0, y - 0.9, EDGE.south - 3], [x1, y, BANK.north + 3], '#aaa79d', '')
  for (const x of [x0, x1 - 0.25]) s.box('painted', [x, y, EDGE.south - 3], [x + 0.25, y + 1, BANK.north + 3], '#c9cccb')
  for (const v of [82, 91, 100]) s.box('concrete', [x0 + 1, SEA - 2, v - 0.6], [x1 - 1, y - 0.9, v + 0.6], '#8f8c84')
}

/** Across the water: white flats cut to points like icebergs, and the blocks of a new quarter. */
function across(work: Town, s: Solid) {
  const random = chance(1994)
  const white = ['#ebe7dc', '#e4e8e8', '#e9e9e4']
  for (let i = 0; i < 13; i++) {
    const [u, v] = bearing(23 + i * 3.1 + random(), 1130 + (i % 3) * 120 + random() * 60)
    if (i % 2) {
      block(work, turnedBox([u, v], 46 + random() * 30, 18, random() * 40 - 10), 0, 6 + Math.floor(random() * 9), 3.3, ['#c9c0b0', '#b7b9b8', '#d8d4c8', '#a7685a'][i % 4], { bay: 4, own: i * 7 })
      continue
    }
    // an iceberg: four upright sides under a roof line that falls from peak to peak
    const ring = turnedBox([u, v], 62, 17, 24 + random() * 20)
    const tops = [[16, 54, 9, 36], [47, 12, 40, 14], [10, 38, 15, 58], [30, 8, 51, 12]][(i >> 1) % 4]
    const spine = ([a, b]: Spot, [c, d]: Spot, t: number): Spot => [a + (c - a) * t, b + (d - b) * t]
    for (const [a, b, way] of [[ring[0], ring[1], 1], [ring[2], ring[3], -1]] as const) for (let m = 0; m < 3; m++) {
      const [p, q] = [spine(a, b, m / 3), spine(a, b, (m + 1) / 3)]
      const [h0, h1] = way > 0 ? [tops[m], tops[m + 1]] : [tops[3 - m], tops[2 - m]]
      const low = Math.floor(Math.min(h0, h1) / 3.2)
      work.walls.wall(p, q, -3, 0, low * 3.2, white[i % 3], [3.4, 3.2, low, i * 5 + m])
      work.walls.face([[q[0], low * 3.2, q[1]], [p[0], low * 3.2, p[1]], [p[0], h0, p[1]], [q[0], h1, q[1]]], white[i % 3])
    }
    for (const [a, b, h] of [[ring[1], ring[2], tops[3]], [ring[3], ring[0], tops[0]]] as const) work.walls.wall(a, b, -3, 0, h, white[(i + 1) % 3], [3.4, 3.2, Math.floor(h / 3.2), i])
    for (let m = 0; m < 3; m++) {
      const [a, b, c, d] = [spine(ring[0], ring[1], m / 3), spine(ring[0], ring[1], (m + 1) / 3), spine(ring[3], ring[2], (m + 1) / 3), spine(ring[3], ring[2], m / 3)]
      work.walls.face([[a[0], tops[m], a[1]], [d[0], tops[m], d[1]], [c[0], tops[m + 1], c[1]], [b[0], tops[m + 1], b[1]]], '#d3dadd')
    }
  }
  // cranes at the far docks
  for (const [d, a] of [[62, 1350], [66, 1400], [70, 1330]]) {
    const [u, v] = bearing(d, a)
    for (const x of [-9, 9]) s.pipe('painted', [[u + x, SEA, v], [u + x * 0.7, 42, v]], 1, '#4f7ba0', 4)
    s.pipe('painted', [[u - 30, 44, v], [u + 46, 46, v]], 1.3, '#4f7ba0', 4)
    s.pipe('painted', [[u, 42, v], [u, 66, v], [u + 40, 46, v]], 0.5, '#4f7ba0', 4)
  }
}

/** One tall tower with a slanting head, and the offices beside the square. */
function offices(work: Town, s: Solid) {
  const [u, v] = bearing(224, 490)
  const y = work.at(u, v)
  const ring = turnedBox([u, v], 24, 24, 12)
  const [top, floor] = [133, (133 - y) / 38]
  block(work, ring, y, 38, floor, '#cfdbe2', { bay: 2.6, flat: null, own: 31 })
  const heads = [9, 12, 3, 0]
  ring.forEach(([p, q], i) => {
    const j = (i + 1) % 4
    work.walls.face([[ring[j][0], top, ring[j][1]], [p, top, q], [p, top + heads[i], q], [ring[j][0], top + heads[j], ring[j][1]]], '#d3dfe6')
  })
  work.walls.face([...ring.map(([p, q], i): At => [p, top + heads[i], q])].reverse(), '#9fa3a3')
  // beside the square: a slab of ten storeys in dark bands
  const slab = turnedBox(bearing(298, 168), 50, 14, 82)
  const high = 36.5
  slab.forEach((a, i) => work.walls.wall(a, slab[(i + 1) % 4], -3, 0, high + 0.6, '#a9a69c'))
  work.roofs.cap(slab, high, '#8f8c86')
  const inner = offset(slab, -3)
  inner.forEach((a, i) => work.walls.wall(a, inner[(i + 1) % 4], high, high, high + 2.8, '#8f8c84'))
  work.roofs.cap(inner, high + 2.8, '#77756f')
  for (let n = 1; n < 10; n++) slab.forEach(([a, b], i) => {
    const [c, d] = slab[(i + 1) % 4]
    const long = Math.hypot(c - a, d - b)
    const [p, q] = [(d - b) / long * 0.12, -(c - a) / long * 0.12]
    s.sheet('steel', [[c + p * 0.5, n * 3.65 + 0.55, d + q * 0.5], [a + p * 0.5, n * 3.65 + 0.55, b + q * 0.5], [a + p * 0.5, n * 3.65 + 3.1, b + q * 0.5], [c + p * 0.5, n * 3.65 + 3.1, d + q * 0.5]], [[long, 0.1], [0, 0.1], [0, 2.65], [long, 2.65]], '#39444b')
    s.face('concrete', [[c + p, n * 3.65 - 0.55, d + q], [a + p, n * 3.65 - 0.55, b + q], [a + p, n * 3.65 + 0.55, b + q], [c + p, n * 3.65 + 0.55, d + q]], '#c3c0b5')
  })
}

/** The streets that climb the hill behind the town until the haze has them: rows of houses along the slope, and the towers of churches over them. */
function hill(work: Town, s: Solid, step: number) {
  const random = chance(1891)
  const mist = (hex: string, far: number) => `#${new Color(hex).lerp(new Color('#c3c8cc'), Math.min(0.5, Math.max(0, (far - 700) / 2400))).getHexString()}`
  const [plaster, tiles] = [['#d3cab4', '#c4b0a2', '#dcd6c8', '#a99482', '#c9c2b4'], ['#8f5a48', '#7c5244', '#75605a', '#625f60']]
  const way = ([u, v]: Spot, along: Spot, a: number, across: number): Spot => [u + along[0] * a - along[1] * across, v + along[1] * a + along[0] * across]
  for (let far = 930; far < 1900; far += step) for (let at = 119 + random() * 3; at < 322;) {
    const long = 34 + random() * 62
    const middle = bearing(at, far + random() * 16)
    const turn = (at + (random() - 0.5) * 22) * Math.PI / 180
    const along: Spot = [Math.cos(turn), Math.sin(turn)]
    at += (long + 10 + random() * 26) / far * 180 / Math.PI
    if (random() < 0.12) continue // a garden, or a school field
    const y = work.at(...middle)
    const [high, colour] = [6 + random() * 4.5, mist(plaster[Math.floor(random() * 5)], far)]
    const ring = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => way(middle, along, a * long / 2, b * 5))
    ring.forEach((a, i) => work.walls.wall(a, ring[(i + 1) % 4], y - 5, y, y + high, colour, [3.4, 3.1, Math.floor(high / 3.1), at + i]))
    const [e, w] = [way(middle, along, long / 2, 0), way(middle, along, -long / 2, 0)]
    const up = ([u, v]: Spot, h: number): At => [u, y + h, v]
    const roof = mist(tiles[Math.floor(random() * 4)], far)
    work.roofs.face([up(ring[3], high), up(ring[2], high), up(e, high + 4.4), up(w, high + 4.4)], roof)
    work.roofs.face([up(ring[1], high), up(ring[0], high), up(w, high + 4.4), up(e, high + 4.4)], roof)
    work.roofs.face([up(ring[2], high), up(ring[1], high), up(e, high + 4.4)], colour)
    work.roofs.face([up(ring[0], high), up(ring[3], high), up(w, high + 4.4)], colour)
  }
  for (const [degrees, far, tall, twin] of [[206, 1010, 46, true], [247, 1240, 52, false], [284, 1120, 44, false], [229, 1560, 50, false], [312, 1380, 48, false]] as const) {
    const [u, v] = bearing(degrees, far)
    const y = work.at(u, v)
    const [wall, roof] = [mist(BRICK, far), mist(degrees % 2 ? '#56606a' : COPPER, far)]
    block(work, turnedBox([u + 17, v], 30, 13, 0), y, 2, 6.5, wall, { bay: 5, flat: null })
    ridge(s, turnedBox([u + 17, v], 30, 13, 0), y + 13, 8, 'seamed', roof, wall)
    for (const dv of twin ? [-4.6, 4.6] : [0]) {
      block(work, turnedBox([u, v + dv], 7.5, 7.5, 0), y, 4, tall * 0.14, wall, { bay: 3.7, flat: null })
      s.lathe('seamed', [u, v + dv], [[5.2, y + tall * 0.56], [2.1, y + tall * 0.74], [0.05, y + tall]], roof, 4)
    }
  }
}

/** Two light trams, the thin roof of their stop, and a blue bus. Their front is towards v. */
function traffic({ to, detail }: Work) {
  const s = new Solid(finely(detail) ? 10 : 6)
  const wagon = (u: number, v: number, long: number, high: number, wide: number, body: string, parts: number, y = 0.06) => {
    const each = long / parts
    for (let i = 0; i < parts; i++) {
      const [z0, z1] = [v - long / 2 + i * each + 0.25, v - long / 2 + (i + 1) * each - 0.25]
      const [w, taper] = [wide / 2, 0.85]
      const nose = (end: number) => (end < 0 ? i === 0 : i === parts - 1)
      const ring = (h: number, inward: number): At[] => [[u - w + inward * 0.2, h, z1 - (nose(1) ? inward : 0)], [u + w - inward * 0.2, h, z1 - (nose(1) ? inward : 0)], [u + w - inward * 0.2, h, z0 + (nose(-1) ? inward : 0)], [u - w + inward * 0.2, h, z0 + (nose(-1) ? inward : 0)]]
      s.loft('lacquer', [ring(y + 0.3, 0), ring(y + 1.15, 0)], body)
      s.loft('steel', [ring(y + 1.15, 0.02), ring(y + high - 0.75, taper * 0.3)], '#1e2a30', { top: false })
      s.loft('lacquer', [ring(y + high - 0.75, taper * 0.3), ring(y + high - 0.2, taper * 0.45), ring(y + high, taper)], body)
      for (let m = 1; m < 4; m++) for (const side of [-1, 1]) s.box('lacquer', [u + side * w - 0.03, y + 1.1, z0 + (z1 - z0) * m / 4 - 0.1], [u + side * w + 0.02, y + high - 0.7, z0 + (z1 - z0) * m / 4 + 0.1], body, 'tb')
      if (i) s.box('lacquer', [u - w + 0.15, y + 0.4, z0 - 0.5], [u + w - 0.15, y + high - 0.3, z0], '#2b2d2f', 'b')
    }
  }
  wagon(-103.8, 26, 32, 3.5, 2.6, '#e4e6e4', 3)
  wagon(-100.2, -66, 32, 3.5, 2.6, '#e4e6e4', 3)
  wagon(-113.5, -8, 12, 3.1, 2.5, '#2f62a0', 1)
  for (const v of [-22, 52]) for (let i = 0; i < 3; i++) s.box('lacquer', [-103.8 + 1.31, 1, v - 10], [-103.8 + 1.33, 1.1, v - 9], '#2f62a0')
  s.box('steel', [-108, 3.5, 4], [-106, 3.66, 44], '#b9bebd', '')
  s.box('concrete', [-108.2, 0, 3], [-105.5, 0.28, 45], '#b5b1a6', 'b')
  for (let v = 7; v < 44; v += 7) s.pipe('steel', [[-107, 0.2, v], [-107, 3.5, v]], 0.07, '#7c8385', 6)
  for (let v = 10; v < 40; v += 14) s.box('boards', [-107.6, 0.68, v], [-107, 0.74, v + 2.4], '#a07c52', '')
  // the wire and its masts
  for (const u of [-103.8, -100.2]) s.pipe('dressed', [[u, 5.6, -140], [u, 5.6, 140]], 0.025, '#3a3c3d', 3)
  for (let v = -130; v <= 130; v += 26) {
    s.pipe('steel', [[-102, 0, v], [-102, 6.6, v]], 0.1, '#5d6365', 6)
    s.pipe('steel', [[-104.2, 6.1, v], [-99.8, 6.1, v]], 0.05, '#5d6365', 4)
  }
  s.raise(to, 'own trams')
}

export function town(given: Work) {
  const work: Town = { ...given, walls: new Mass(true), roofs: new Mass() }
  const { to, detail } = work
  const whole = finely(detail)
  const s = new Solid(whole ? 8 : 5)
  cathedral(work, s)
  townHall(work, s)
  customs(work, s)
  south(work, s)
  across(work, s)
  offices(work, s)
  hill(work, s, detail.mouldings ? 74 : whole ? 280 : 600)
  s.raise(to, 'own town', { casts: whole })
  to.add(work.walls.shape()!, { name: 'own town walls', frame: 'building', finish: 'facade', casts: whole, receives: true })
  to.add(work.roofs.shape()!, { name: 'own town roofs', frame: 'building', finish: 'lead', receives: true })
  traffic(given)
}

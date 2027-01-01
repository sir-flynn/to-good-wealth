import type { Point, Spot } from '../../kit/building/Faces'
import { byTrench, GAP, onTrench, rockAt, rockReach, skyAt, sunny, trenchFloor, trodden } from './land'
import { type Fine, FLOOR, PIT, TRENCH, trenchHalf } from './measures'
import { chance } from '../../kit/random'
import { clamp, mix, noise, rough, smooth } from '../../kit/noise'
import type { Sheets, Tone } from './sheets'

// The bare rock has two finishes. In `bedrock`, where it was cut down, red says how much lichen grows, green how much light gets there and blue how much
// water has run. In `bare rock`, where it lies open, red says how much the masons' tools have marked it, green the light, and blue how trodden it is.

interface Hole { side: number; along: number; foot: number; wide: number; high: number; deep: number; /** Its head is square. */ square?: boolean }
const gapAt = -(GAP[0].v + GAP[1].v) / 2
/** Holes in the walls, once graves and cells: the side, how far along it, how high up, how wide, high and deep. Sides run as the walls of the church do. */
const CAVES = (() => {
  const random = chance(61)
  const all: Hole[] = Array.from({ length: 16 }, (_, i) => {
    const small = i % 4 > 1
    return { side: i >> 2, along: (i % 4 - 1.5) * 4.6 + (random() - 0.5) * 2, foot: small ? 0.4 + random() * 2 : 0, wide: (small ? 0.7 : 1.2) + random() * 0.3, high: (small ? 0.8 : 1.6) + random() * 0.3, deep: (small ? 0.7 : 1) + random() * 0.3 }
  })
  // and niches higher up, cut square
  for (const [side, along, foot, wide, high] of [[0, -5.6, 5.2, 0.9, 1.1], [0, -3.9, 5.3, 0.8, 1], [0, 2.4, 6.8, 1, 1.3], [0, 7.6, 4.4, 1.3, 0.9], [1, -7.2, 6.4, 0.9, 1.2], [1, -1.1, 4.7, 1.5, 0.9], [1, 3.4, 6, 0.9, 1.1], [1, 5, 6, 0.9, 1.1], [2, -4, 4, 1, 1.2], [2, 3, 5, 0.9, 1], [3, 1.5, 4.5, 1, 1.2], [3, 5.5, 3.6, 1, 1]] as const) all.push({ side, along, foot, wide, high, deep: 0.62, square: true })
  return all.filter(({ side, along }) => side < 3 || Math.abs(along - gapAt) > 3.4)
})()
/** 1 in the middle of a hole, 0 outside. */
const caveAt = (side: number, along: number, up: number) => CAVES.reduce((most, { side: s, along: at, foot, wide, high, deep, square }) => {
  if (s !== side) return most
  const [x, y] = [Math.abs(along - at) / (wide / 2), (up - foot) / high]
  const inside = y < 0 ? Math.max(x, 1 - y * 5) : square ? Math.max(x, y) : y < 0.6 ? x : Math.hypot(x, (y - 0.6) / 0.4)
  return Math.max(most, deep * smooth(1.16, 0.9, inside))
}, 0)

/** The uppermost half metre is broken, and laid stone by stone. */
const LIP = 0.55
/** Out of its own plane, a wall goes this far back into the rock. */
function worn(side: number, along: number, y: number, top: number) {
  const up = y - FLOOR
  const coarse = rough(along / 3.1 + side * 9, y / 2.6, side * 3.7, 4) * 1.3 + rough(along / 0.8 + side * 5, y / 0.5, 1, 2) * 0.16
  // it was cut down a lift at a time, and every lift stands out a little from the one above
  const lift = (y / 1.35 + rough(along / 5, side, 2, 2) * 0.7) % 1
  const cut = 0.13 * (lift < 0 ? lift + 1 : lift)
  // beside the gap it may not come out through the wall of the trench
  const gap = side === 3 ? Math.max(-GAP[1].v - along, along + GAP[0].v, 0) : 9
  // the ground under the map climbs again a few metres behind the wall, and no hole may reach it
  return Math.min(gap * 0.3, 1.02 + up * 0.12, (coarse + cut + 0.08) * smooth(0, 0.8, Math.min(up + 0.25, 11 - Math.abs(along) + 0.3)) * smooth(top - LIP, top - 1.7, y) + caveAt(side, along, up) * smooth(top - LIP, top - 1.2, y))
}

/** The four sides of a square that is 2 wide, as seen from within it: each from left to right. */
const SIDES = (side: number, t: number): Spot => ([[t, -1], [1, t], [-t, 1], [-1, -t]] as const)[side]

/** One net from the foot of the church over the floor and up the walls, as far as their broken edge. */
function walls(sheets: Sheets, zero: number, fine: Fine) {
  const n = [24, 32, 76, 104][fine]
  // closer together towards the corners, and with a column at either side of the gap
  const along = Array.from({ length: n }, (_, i) => {
    const t = i / n * 2 - 1
    return t + Math.sin(t * Math.PI) * 0.06
  })
  const spots = [0, 1, 2, 3].flatMap((side) => {
    const line = along.slice()
    if (side === 3) for (const { v } of GAP) line[line.reduce((best, t, i) => (Math.abs(t + v / PIT) < Math.abs(line[best] + v / PIT) ? i : best), 0)] = -v / PIT
    return line.map((t) => ({ side, t, at: SIDES(side, t) }))
  })
  const open = ({ side, t }: { side: number; t: number }) => side === 3 && -t * PIT < Math.max(GAP[0].v, GAP[1].v) + 1e-3 && -t * PIT > Math.min(GAP[0].v, GAP[1].v) + 1e-3
  const high = [8, 11, 27, 36][fine]
  const inner = fine > 1 ? [2, 5, 6.6, 7.6, 8.4, 9.2, 9.9, 10.5, 10.85] : [3, 6.6, 8.5, 10, 10.85]
  const rows = inner.length + high
  const shade = new Float32Array(rows * spots.length)
  const at = (row: number, column: number): Point => {
    const { side, t, at: [x, z] } = spots[column]
    if (row < inner.length) {
      const [u, v] = [x * inner[row], z * inner[row]]
      return [u, zero + FLOOR + rough(u / 1.7, 2, v / 1.7, 3) * 0.3 * smooth(6.2, 7.4, inner[row]) + 0.04 * (inner[row] - 8), v]
    }
    const top = rockAt(x * PIT, z * PIT)
    const y = mix(FLOOR, top - LIP, ((row - inner.length + 0.25) / (high - 0.75)) ** 0.96)
    const h = PIT + worn(side, t * PIT, y, top)
    shade[row * spots.length + column] = clamp(caveAt(side, t * PIT, y - FLOOR) / 0.9)
    const sideways = PIT + (h - PIT) * Math.abs(t) ** 8
    return side % 2 ? [x * h, zero + y, z * sideways] : [x * sideways, zero + y, z * h]
  }
  sheets.net('bedrock', rows, spots.length, at, (row, column, [u, y, v]): Tone => {
    const up = y - zero
    const wall = row >= inner.length
    const light = skyAt(u, up, v) * (1 - 0.86 * shade[row * spots.length + column]) * (fine ? 1 : mix(0.5, 1, sunny([u, up + 0.05, v])))
    return [wall ? 0.3 * smooth(3.4, 0.6, rockAt(u, v) - up) + 0.2 * noise(u / 3, up / 3, v / 3) : 0, light, wall ? 0.25 + 0.75 * noise(u / 2.2, 1, v / 2.2) : 0]
  }, { loop: true, skip: (row, column) => row >= inner.length - 1 && open(spots[column]) })
}

/** Within so many metres of the trench, and not off its upper end. */
const trenched = (u: number, v: number, more: number) => {
  const { apart, along, middle: [a, b] } = byTrench(u, v)
  const [from, next] = TRENCH
  const before = Math.hypot(a - from[0], b - from[1]) < 0.01 && (u - from[0]) * (from[0] - next[0]) + (v - from[1]) * (from[1] - next[1]) > 0
  return !before && apart < trenchHalf(along) + more
}
const openTone = (u: number, v: number): Tone => [smooth(2.6, 0.3, Math.min(Math.max(Math.abs(u), Math.abs(v)) - PIT, Math.max(0, byTrench(u, v).apart - 1))), 1, trodden(u, v)]

/** The open rock from a step behind the edge of the pit outwards, until it goes under the grass. */
function open(sheets: Sheets, zero: number, land: (u: number, v: number) => number, fine: Fine) {
  const n = [22, 30, 60, 76][fine]
  const spots = [0, 1, 2, 3].flatMap((side) => Array.from({ length: n }, (_, i) => SIDES(side, i / n * 2 - 1)))
  const count = fine > 1 ? 24 : 11
  const outer = Array.from({ length: count }, (_, i) => 0.66 + 27 * ((i / (count - 1)) ** (fine > 1 ? 1.35 : 1.8)))
  const at = (row: number, column: number): Point => {
    const [x, z] = spots[column]
    const h = PIT + outer[row]
    const by = mix(h, h * 1.13 / Math.hypot(x, z), smooth(2, 16, outer[row]))
    const [u, v] = [x * by, z * by]
    const r = Math.hypot(u, v)
    const sinks = smooth(rockReach(u, v) - 1.5, rockReach(u, v) + 2.5, r)
    return [u, zero + rockAt(u, v) - (r > 36 ? 0 : sinks * 1.1) + (r > 36 ? Math.min(0, land(u, v) - zero - rockAt(u, v) - 0.6) : 0), v]
  }
  const cut: [row: number, column: number][] = []
  sheets.net('bare rock', count, spots.length, at, (_row, _column, [u, , v]) => openTone(u, v), {
    loop: true,
    skip(row, column) {
      const corners = [at(row, column), at(row + 1, column), at(row, (column + 1) % spots.length), at(row + 1, (column + 1) % spots.length)]
      for (const a of [0, 0.25, 0.5, 0.75, 1]) for (const b of [0, 0.25, 0.5, 0.75, 1]) {
        const [u, v] = [0, 2].map((k) => mix(mix(corners[0][k], corners[1][k], a), mix(corners[2][k], corners[3][k], a), b))
        if (!trenched(u, v, 0.5)) continue
        cut.push([row, column])
        return true
      }
      return false
    },
  })
  // where the trench goes through them, the meshes of the net are made small, and only those right over it left out
  const pieces = fine > 1 ? 6 : 7
  for (const [row, column] of cut) {
    const [a, b, c, d] = [at(row, column), at(row, (column + 1) % spots.length), at(row + 1, column), at(row + 1, (column + 1) % spots.length)]
    const on = (i: number, j: number): Point => {
      const [u, y, v] = [0, 1, 2].map((k) => mix(mix(a[k], b[k], j / pieces), mix(c[k], d[k], j / pieces), i / pieces))
      return [u, i % pieces && j % pieces ? zero + rockAt(u, v) : y, v]
    }
    sheets.net('bare rock', pieces + 1, pieces + 1, on, (_i, _j, [u, , v]) => openTone(u, v), { skip(i, j) {
      const [u, , v] = on(i + 0.5, j + 0.5)
      return trenched(u, v, 0.42)
    } })
  }
}

/** The broken edge of cut rock: stones of every length with flat faces, some of them gone from it. `at` runs to the right as seen from the hole, and `room` says how far back they may reach. */
function lip(sheets: Sheets, zero: number, long: number, size: number, seed: number, at: (s: number) => { at: Spot; back: Spot }, light: (deep: number) => number, room: (s: number) => number = () => 9) {
  const random = chance(seed)
  const joints: { s: number; back: number; drop: number; low: number }[] = []
  for (let s = 0; s < long;) {
    const far = Math.min(long, s + size * (0.35 + random() ** 2 * 2.2))
    const gone = random() < 0.16 ? 0.24 : 0
    const [back, drop] = [0.03 + random() ** 2 * 0.3 + gone, 0.04 + random() * 0.14 + gone * 0.9]
    for (const end of [Math.min(s + 0.03, far), far]) joints.push({ s: end, back: back + (random() - 0.5) * 0.1, drop: drop + (random() - 0.5) * 0.06, low: random() * 0.05 })
    s = far
  }
  // both edges that meet at a corner have to end in one spot
  for (const end of [joints[0], joints[joints.length - 1]]) Object.assign(end, { back: 0.05, drop: 0.05, low: 0 })
  joints[0].s = 0
  const corner = ({ s, back, drop, low }: typeof joints[number], row: number): Point => {
    const { at: [u, v], back: [a, b] } = at(s)
    const out = Math.min([-0.02, -0.05 + back * 0.3, Math.max(0.02, back), 0.95][row], 0.02 + 0.01 * row + room(s) * 0.42)
    const [x, z] = [u + a * out, v + b * out]
    const top = rockAt(u, v)
    return [x, zero + [top - LIP - 0.1, top - drop - low, top - low, rockAt(x, z) - 0.05][row], z]
  }
  for (let i = 1; i < joints.length; i++) for (let row = 0; row < 3; row++) {
    const own = 0.9 + 0.2 * random()
    sheets.net(row ? 'bare rock' : 'bedrock', 2, 2, (r, j) => corner(joints[i - 1 + j], row + r), (_r, _j, [u, , v]): Tone => (row ? [1, (row === 1 ? 0.84 : 1) * own, row > 1 ? trodden(u, v) * 0.5 : 0] : [0.34, light(0.4) * own, 0.3]))
  }
}

/** All of the rock: the pit, the open sheet round it, and the trench. */
export function bedrock(sheets: Sheets, zero: number, land: (u: number, v: number) => number, fine: Fine) {
  sheets.group = 'own bedrock'
  walls(sheets, zero, fine)
  open(sheets, zero, land, fine)
  const size = [1.3, 1, 0.5, 0.42][fine]
  for (const side of [0, 1, 2, 3]) {
    const edge = (from: number, to: number, seed: number, room?: (s: number) => number) => lip(sheets, zero, to - from, size, seed, (s) => {
      const t = (from + s) / PIT
      const [x, z] = SIDES(side, t)
      // towards a corner the stones of both sides turn to meet
      const turned = Math.sign(t) * Math.abs(t) ** 24
      return { at: [x * PIT, z * PIT], back: SIDES(side, turned) }
    }, () => 1, room)
    if (side < 3) edge(-PIT, PIT, 70 + side)
    else {
      const [a, b] = GAP.map(({ v }) => -v).sort((p, q) => p - q)
      edge(-PIT, a, 73, (s) => a + PIT - s)
      edge(b, PIT, 74, (s) => s)
    }
  }
  trench(sheets, zero, size, fine)
}

/** The trench: worn steps between two rough walls, and out through the side of the pit. */
function trench(sheets: Sheets, zero: number, size: number, fine: Fine) {
  const columns = [26, 32, 70, 100][fine]
  const rows = [5, 6, 15, 20][fine]
  const length = TRENCH.slice(1).reduce((sum, [a, b], i) => sum + Math.hypot(a - TRENCH[i][0], b - TRENCH[i][1]), 0)
  const shaded = (deep: number) => mix(1.15, 1.3, smooth(0, 7, deep)) * (fine ? 1 : mix(1, 0.62, smooth(0.05, 1, deep)))
  for (const [i, way] of ([-1, 1] as const).entries()) {
    const end = GAP[i].along
    const edge = (t: number, out = 0): Spot => {
      const { at: [u, v], side: [a, b] } = onTrench(t)
      const wide = (trenchHalf(t) + out) * way
      return [u + a * wide, v + b * wide]
    }
    const back = (t: number, y: number) => rough(t * 8 + way * 5, y / 1.5, way, 2) * 0.5 + rough(t * 26, y * 1.6, way * 3, 3) * 0.3 + ((y / 1.2 + 40 + rough(t * 9, way, 4, 2) * 0.6) % 1) * 0.14
    // from left to right as seen from within: down the trench on the left, and up it on the right
    const along = (share: number) => (way < 0 ? share : 1 - share) * end
    sheets.net('bedrock', rows, columns, (row, j) => {
      const t = along(j / (columns - 1))
      const top = rockAt(...edge(t))
      const floor = trenchFloor(t) - 0.35
      const y = mix(floor, Math.max(floor + 0.02, top - LIP), row / (rows - 1))
      const free = smooth(0, 0.06, end - t) * smooth(top - LIP, top - 1.5, y)
      const [u, v] = edge(t, back(t, y) * free)
      return [u, zero + y, v]
    }, (_row, _j, [u, y, v]): Tone => [0.12 + 0.2 * noise(u / 2, y / 2, v / 2), shaded(rockAt(u, v) - (y - zero)), 0])
    lip(sheets, zero, length * end, size, 80 + way, (s) => {
      const { side: [a, b] } = onTrench(along(s / (length * end)))
      return { at: edge(along(s / (length * end))), back: [a * way, b * way] }
    }, shaded, (s) => (way < 0 ? length * end - s : s))
    // the sharp piece of rock between the two edges
    sheets.net('bare rock', 6, 4, (row, j) => {
      const far = (way < 0 ? 5 - row : row) * 0.56
      const [p, q]: [Spot, Spot] = [[-PIT - 0.01, GAP[i].v + way * far], edge(end - far / length, 0.01)]
      const [u, v] = [mix(p[0], q[0], j / 3), mix(p[1], q[1], j / 3)]
      return [u, zero + rockAt(u, v) - 0.03, v]
    }, (_row, _j, [u, , v]): Tone => [0.6, 1, trodden(u, v) * 0.5])
  }
  // its steps are hollow in the middle, and no two are as long
  const [begins, ends] = [trenchFloor(0), FLOOR]
  const count = 24
  const fromY = (y: number) => {
    let [low, high] = [0, GAP[0].along]
    for (let i = 0; i < 20; i++) {
      const half = (low + high) / 2
      if (trenchFloor(half) > y) low = half
      else high = half
    }
    return low
  }
  const across = fine > 1 ? 7 : 3
  for (let i = 0; i < count; i++) {
    const y = mix(begins, ends, i / count)
    const wander = (n: number) => (n && n < count ? (noise(n * 3.7, 2, 9) - 0.5) * 0.02 : 0)
    const [from, to] = [fromY(y) + wander(i), i === count - 1 ? 1 : fromY(mix(begins, ends, (i + 1) / count)) + wander(i + 1)]
    const spot = (t: number, j: number, height: number): Point => {
      const { at: [u, v], side: [a, b] } = onTrench(t)
      const x = (j / (across - 1) * 2 - 1) * -1
      const wide = x * (trenchHalf(t) + 0.45)
      return [Math.min(-PIT + 0.3, u + a * wide), zero + height - 0.06 * (1 - x * x) + rough(u + a * wide, height, v + b * wide, 2) * 0.08, v + b * wide]
    }
    const tone = (by: number) => (_r: number, _j: number, [u, h, v]: Point): Tone => [0.55, shaded(rockAt(u, v) - (h - zero)) * by, 0.75]
    sheets.net('bare rock', 2, across, (r, j) => spot(r ? from : to, j, y - (r ? 0 : 0.03)), tone(1))
    sheets.net('bare rock', 2, across, (r, j) => spot(to, j, r ? y - 0.03 : mix(begins, ends, (i + 1) / count)), tone(0.8))
  }
}

/** The small square pool in the north of the floor, with reeds in its green water. */
export function pool(sheets: Sheets, zero: number, fine: Fine) {
  sheets.group = 'own pool'
  const [u0, v0, side] = [-9.3, -9.6, 2.5]
  const [top, water] = [zero + FLOOR + 0.28, zero + FLOOR + 0.16]
  const ring = (out: number): Spot[] => [[u0 - out, v0 - out], [u0 + side + out, v0 - out], [u0 + side + out, v0 + side + out], [u0 - out, v0 + side + out]]
  for (const [[a, ya], [b, yb]] of [[[0.3, top - 0.5], [0.26, top]], [[0.26, top], [0, top]], [[0, top], [0, water - 0.1]]] as const) for (let i = 0; i < 4; i++) {
    const [p, q] = [i, (i + 1) % 4]
    sheets.net('bedrock', 2, 2, (row, j) => {
      const [u, v] = ring(row ? b : a)[j ? p : q]
      return [u, row ? yb : ya, v]
    }, [0.1, 0.55, 0.4])
  }
  const random = (n: number) => noise(n * 7.7, 3, 5)
  for (let i = 0; i < [10, 14, 34, 46][fine]; i++) {
    const [u, v, high] = [u0 + 0.15 + random(i) * 0.9, v0 + 0.15 + random(i + 90) * 2.1, 0.5 + random(i + 50) * 0.9]
    const lean = (random(i + 30) - 0.5) * 0.5
    sheets.net('soft', 2, 2, (row, j) => [u + (row ? lean : 0) + (j - 0.5) * 0.035 * (row ? 0.2 : 1), water + row * high, v + (row ? lean * 0.6 : 0)], (row) => (row ? [0.12, 0.17, 0.05] : [0.03, 0.05, 0.02]))
  }
  return { middle: [u0 + side / 2, v0 + side / 2] as Spot, side, water }
}

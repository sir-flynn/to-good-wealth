import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { alongLine } from '../../kit/land/rows'
import type { Pen } from '../../kit/land/plan'
import type { Stand } from '../../kit/parts'
import type { Kind } from '../../kit/plants/kinds'
import { NATURE } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import type { Work } from '../kind'
import { byTrench, rockAt, rockReach } from './land'
import { EAVES, type Fine, FLOOR, GABLE, PIT, RING, SPAN } from './measures'
import { mix, noise, rough, smooth } from '../../kit/noise'
import { between, Sheets, type Tone, tone } from './sheets'

// What lies round the rock: the low new wall, the grass, old trees, the houses on the slope above, and the rain that has gone over.

/** From so many degrees of the compass and metres off to a spot of our own axes, which lie ten degrees round from the map's. */
export const spotAt = (bearing: number, far: number): Spot => {
  const a = (bearing - 10) * Math.PI / 180
  return [Math.sin(a) * far, -Math.cos(a) * far]
}
/** Brown and grey stones, as they came out of the ground. */
const STONES = ['#6b5347', '#7d6a5c', '#8b8075', '#5f4a41', '#96877a', '#74604f'].map((hex) => new Color(hex))

/** A square with its corners well rounded, from one angle to another. */
const rounded = (half: number, from: number, to: number, steps: number): Spot[] => Array.from({ length: steps + 1 }, (_, i): Spot => {
  const a = mix(from, to, i / steps)
  const [s, c] = [Math.sin(a), -Math.cos(a)]
  const by = half / (Math.abs(s) ** 5 + Math.abs(c) ** 5) ** 0.2
  return [s * by, c * by]
})

/** A block of stone broken by hand: six faces, none of them square to another, and a unit each way. */
const block = (seed: number) => {
  const s = new Sheets()
  const off = (n: number) => (noise(n * 3.7, seed * 5.3, 1) - 0.5) * 0.5
  const corner = (x: number, y: number, z: number): Point => {
    const n = x + y * 2 + z * 4 + 1
    return [x - 0.5 + off(n), y - 0.5 + off(n + 20) * 0.7, z - 0.5 + off(n + 40)]
  }
  const faces: readonly (readonly [Point, Point, Point, Point])[] = [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]]
  faces.forEach((face, i) => s.net('soft', 2, 2, (row, j) => corner(...face[row ? (j ? 2 : 3) : j]), [0.84 + 0.2 * noise(i, seed, 3), 0.84 + 0.2 * noise(i, seed, 3), 0.84 + 0.2 * noise(i, seed, 3)]))
  // its edges are worn, and catch the light as round things do
  const shape = s.shape()
  const [{ array: position }, { array: normal }] = [shape.attributes.position, shape.attributes.normal]
  for (let n = 0; n < normal.length; n += 3) {
    const worn = [0, 1, 2].map((m) => normal[n + m] + position[n + m] * 0.75)
    const long = Math.hypot(...worn)
    for (let m = 0; m < 3; m++) normal[n + m] = worn[m] / long
  }
  return shape
}

/** The gate behind the chairs, due east: radians round from the north. */
const GATE = 1.58
/** The new wall, laid dry stone by stone. It is done in the north and east; towards the west both its ends are still going up, and the stones for them lie about. */
function ringWall({ k, to }: Work, zero: number, fine: Fine) {
  const ground = (u: number, v: number) => zero + rockAt(u, v)
  const [from, until] = [-0.98, 3.3]
  const random = chance(77)
  const sets: Stand[][] = [[], [], []]
  const stoneAt = (at: Point, turn: number, size: Point) => sets[Math.floor(random() * 3)].push({ at, turn, size, colour: STONES[Math.floor(random() * STONES.length)].clone().multiplyScalar(0.8 + random() * 0.45) })
  /** How high it has been built, from 0 to 1. */
  const done = (a: number) => Math.min(smooth(from, from + 0.42, a), smooth(until, until - 0.7, a)) * (Math.abs(a - GATE) < 0.115 ? 0 : 1)
  k.group = 'own ring wall'
  // its heart is in the dark between the stones. The small screens have that alone, and the stones on top of it
  for (const [a, b] of [[from + 0.3, GATE - 0.135], [GATE + 0.135, until - 0.48]]) alongLine(k, fine > 1 ? 'stucco' : 'drystone', rounded(RING, a, b, fine > 1 ? 36 : 20).flat(), ground, { high: fine > 1 ? 0.6 : 0.8, thick: fine > 1 ? 0.3 : 0.5, colour: fine > 1 ? '#2e2420' : '#7d6c60', foot: 0.4, step: 3 })
  const line = rounded(RING, from, until, 900)
  const [courses, long] = fine > 1 ? [5, 0.36] : [1, 0.5]
  for (let course = 0; course < courses; course++) for (const side of fine > 1 ? [-1, 1] : [0]) {
    let next = random() * long
    let run = 0
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]]
      run += Math.hypot(c - a, d - b)
      if (run < next) continue
      const wide = long * (0.55 + random() * 0.95)
      next = run + wide * 0.97
      const turn = Math.atan2(b - d, c - a)
      const high = 0.185 * (0.85 + random() * 0.4)
      const y = fine > 1 ? (course + 0.5) * 0.18 : 0.84
      if (y / 0.95 > done(mix(from, until, i / (line.length - 1))) + (random() - 0.5) * 0.12) continue
      const out = side * (0.16 - course * 0.012) + (random() - 0.5) * 0.05
      // the upper ones go right through it, and are its flat top
      const [u, v, deep] = [c - (d - b) / Math.hypot(c - a, d - b) * out, d + (c - a) / Math.hypot(c - a, d - b) * out, course === courses - 1 ? 0.36 : 0.26]
      stoneAt([u, ground(u, v) + y, v], turn + (random() - 0.5) * 0.16, [wide, high, (fine > 1 ? deep : 0.5) * (0.9 + random() * 0.3)])
    }
  }
  for (let i = 0; i < (fine > 1 ? 110 : 24); i++) { // fallen, or not yet laid
    const end = i % 5
    const a = end < 2 ? from - 0.06 + random() * 0.4 : end < 4 ? until - 0.5 + random() * 0.6 : mix(from, until, random())
    const [[u, v]] = rounded(RING + (end < 4 ? (random() - 0.5) * 3 : random() < 0.5 ? -0.7 - random() : 0.7 + random()), a, a, 1)
    const size = 0.16 + random() * 0.24
    stoneAt([u, ground(u, v) + size * 0.24, v], random() * 6, [size * 1.5, size * 0.75, size])
  }
  sets.forEach((stands, i) => to.crowd(to.shape(`block ${i}`, () => block(i + 1)), stands, { name: 'own ring wall stones', frame: 'building', finish: 'rubble stones', casts: fine > 0, receives: true }))
}
const stone = (sides: number) => {
  const s = new Sheets()
  s.boulder('soft', [0, 0, 0], [1, 1, 1], 4, [1, 1, 1], sides)
  return s.shape()
}

/** Blades of dry and of new grass from one root, a unit high. */
const tuft = (blades: number, rows = 3) => {
  const s = new Sheets()
  const random = chance(9)
  for (let i = 0; i < blades; i++) {
    const [a, out, high, wide] = [i / blades * 6.283 + random(), 0.25 + random() * 0.5, 0.6 + random() * 0.5, 0.035 + random() * 0.03]
    const [c, d] = [Math.cos(a), Math.sin(a)]
    s.net('soft', rows, 2, (row, j) => {
      const t = row / (rows - 1)
      const w = wide * (j ? 1 : -1) * (1 - t)
      return [d * (0.05 + out * t * t) + c * w, high * t * (1.1 - 0.25 * t), c * (0.05 + out * t * t) - d * w]
    }, (row): Tone => tone('#ffffff', 0.55 + 0.45 * row / (rows - 1)))
  }
  return s.shape()
}

function grass({ to, at }: Work, zero: number, fine: Fine) {
  const random = chance(314)
  const [STRAW, GREEN] = [new Color('#9c8a4e'), new Color('#6c8434')]
  const stands: { at: Point; turn: number; size: number; colour: Color }[] = []
  const most = [700, 1300, 2000, 6000][fine]
  for (let i = 0; i < most * 4 && stands.length < most; i++) {
    const [a, r] = [random() * 6.283, 24 + random() * 34]
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    const beyond = r - rockReach(u, v)
    // thick where the rock ends, thin further out, and here and there in a hollow of the rock
    const wanted = beyond > -0.6 ? mix(1, 0.25, smooth(2, 20, beyond)) : noise(u / 2.3, 4, v / 2.3) > 0.74 && Math.max(Math.abs(u), Math.abs(v)) > 19 ? 0.5 : 0
    if (random() > wanted || byTrench(u, v).apart < 1.6) continue
    const y = Math.max(at(u, v), beyond < 2 ? zero + rockAt(u, v) - 1.1 * smooth(-1.5, 2.5, beyond) : -Infinity)
    stands.push({ at: [u, y - 0.03, v], turn: random() * 6.3, size: (fine > 1 ? 0.2 : 0.34) * (0.7 + random() * 0.8), colour: STRAW.clone().lerp(GREEN, 0.45 + noise(u / 6, 8, v / 6) * 0.6 + random() * 0.2).multiplyScalar(0.8 + random() * 0.4) })
  }
  to.crowd(to.shape(`grass ${fine > 1 ? 6 : 4}`, () => tuft(fine > 1 ? 6 : 4, fine > 1 ? 3 : 2)), stands, { name: 'own grass', frame: 'building', finish: 'soft', receives: true, spare: 'detail' })
  const stones = Array.from({ length: fine > 1 ? 130 : 40 }, () => {
    const a = random() * 6.283
    const r = rockReach(Math.sin(a), Math.cos(a)) - 3 + random() * 14
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    const size = 0.1 + random() ** 4 * 0.4
    const y = r < rockReach(u, v) - 1.5 ? zero + rockAt(u, v) : at(u, v)
    return { at: [u, y + size * 0.1, v] as Point, turn: random() * 6, size: [size * 1.2, size * 0.7, size] as Point, colour: new Color('#7d6b60').multiplyScalar(0.7 + random() * 0.6) }
  }).filter(({ at: [u, , v] }) => byTrench(u, v).apart > 1.8)
  to.crowd(to.shape(`stone ${fine > 2 ? 7 : 5}`, () => stone(fine > 2 ? 7 : 5)), stones, { name: 'own loose stones', frame: 'building', finish: 'rubble stones', receives: true, casts: fine > 0 })
}

/** The trees about the rock, none of them between whoever arrives and the church: old olives, junipers, and thorn with flat crowns. */
const TREES: readonly (readonly [kind: Kind, bearing: number, far: number, high: number, ring: 1 | 2 | 3])[] = (() => {
  const random = chance(23)
  const row = (kind: Kind, count: number, from: number, to: number, near: number, low: number) => Array.from({ length: count }, (_, i) => [kind, from + (to - from) * i / (count - 1) + (random() - 0.5) * 9, near + random() * 15, low + random() * 2.4, kind === 'olive' && i % 4 === 2 ? 3 : 2] as const)
  return [...row('olive', 11, 268, 548, 31, 6), ...row('cypress', 7, 78, 372, 50, 10), ...row('acacia', 5, 18, 320, 50, 7.6)]
})()
/** Spots all round that never fall into rows: each a golden angle further on. */
const scattered = (i: number, from: number, near: number, deep: number) => [from + i * 137.5, near + (i * 0.618 % 1) * deep] as const

function trees({ plant, detail, at, to }: Work, fine: Fine) {
  const random = chance(1207)
  const of = new Map<string, { kind: Kind; ring: 0 | 1 | 2 | 3; list: { at: Spot; high: number; wide: number; tint?: Color }[] }>()
  const put = (kind: Kind, at: Spot, high: number, ring: 0 | 1 | 2 | 3, tint?: Color) => {
    const key = `${kind} ${ring} ${tint ? 1 : 0}`
    const found = of.get(key) ?? { kind, ring, list: [] }
    found.list.push({ at, high, wide: high * NATURE[kind].wide * (kind === 'cypress' ? 2.1 : 1) * (0.9 + random() * 0.25), tint })
    of.set(key, found)
  }
  for (const [kind, bearing, far, high, ring] of TREES) if (ring > 1 || fine > 1) put(kind, spotAt(bearing, far), high, fine || ring < 3 ? ring : 2, kind === 'cypress' ? new Color(1.5, 1.35, 1.1) : undefined)
  // tall gums in groves on the slopes, with junipers and thorn between them
  const gum = () => new Color(0.42 + random() * 0.14, 0.56 + random() * 0.14, 0.72 + random() * 0.2)
  const groves = Array.from({ length: 15 }, (_, i) => scattered(i, 24, 118, 200))
  for (const [bearing, far] of groves) for (let i = 0; i < [5, 7, 9, 11][fine]; i++) {
    const spot = spotAt(bearing + (random() - 0.5) * 1500 / far, far + (random() - 0.5) * 24)
    put(i % 4 === 3 ? 'broad' : 'birch', spot, 14 + random() * 11, far < 160 ? 1 : 0, gum())
  }
  for (let i = 0; i < [70, 90, 130, 170][fine]; i++) {
    const spot = spotAt(random() * 360, 66 + random() ** 1.3 * 330)
    const sort = random()
    put(sort < 0.4 ? 'acacia' : sort < 0.7 ? 'olive' : sort < 0.85 ? 'cypress' : 'bush', spot, sort < 0.85 ? 4 + random() * 6 : 1.6 + random() * 1.6, Math.hypot(...spot) < 130 ? 1 : 0)
  }
  if (detail.garden === 'whole') for (let i = 0; i < 46; i++) { // scrub where the rock ends
    const a = random() * 6.283
    const r = rockReach(Math.sin(a), Math.cos(a)) + 2 + random() * 16
    put('bush', [Math.sin(a) * r, Math.cos(a) * r], 0.7 + random() * 1.3, 1)
  }
  const stems: Stand[] = []
  for (const { kind, ring, list } of of.values()) {
    const some = list.filter(({ at: [u, v], high }) => high < 3 || !houseNear(u, v))
    plant(kind, some, ring)
    // a crown in its plainest shape has no stem, and would hang over the slope like a bird
    if (ring <= 1 - fine && kind !== 'bush') for (const { at: [u, v], high } of some) stems.push({ at: [u, at(u, v) - 0.3, v], size: [high * 0.022, high * 0.62, high * 0.022], colour: new Color(kind === 'birch' ? '#a89a86' : '#6a5543') })
  }
  to.crowd(to.shape('stem', () => {
    const s = new Sheets()
    s.turned('soft', 0, 0, [[1, 0], [0.6, 1]], [1, 1, 1], 4)
    return s.shape()
  }), stems, { name: 'own stems', frame: 'building', finish: 'soft', receives: true })
}

interface House { at: Spot; round: boolean; turn: number; size: number }
const HOUSES: readonly House[] = (() => {
  const random = chance(1969)
  const list: House[] = []
  const free = ([u, v]: Spot, gap: number) => list.every(({ at: [a, b] }) => Math.hypot(a - u, b - v) > gap)
  // some of the old round houses of stone are near enough to see the thatch, and some fifteen more stand up the slope, each in its yard
  for (let i = 0; i < 8; i++) { // three families: on the left, far behind and on the right, as one arrives
    const family = i % 3
    list.push({ at: spotAt(13 + family * 41 + (i - family) * 1.7, 84 - family * 5 + (i % 2) * 11), round: true, turn: i * 2.3, size: 0.95 + random() * 0.15 })
  }
  for (let i = 0; i < 90 && list.length < 23; i++) {
    const at = spotAt(-12 + random() * 74, 176 + random() * 84)
    if (free(at, 13)) list.push({ at, round: true, turn: random() * 6.283, size: 0.9 + random() * 0.2 })
  }
  // and the town's small ones, in knots of a few families about a yard, with their gables this way and that
  const knots = Array.from({ length: 25 }, (_, i) => scattered(i, 66, 152, 120))
  for (const [bearing, far] of knots) {
    const [[u, v], facing] = [spotAt(bearing, far), random() * 3]
    for (let i = 0; i < 9; i++) {
      const [a, r] = [random() * 6.283, 5 + random() * 19]
      const at: Spot = [u + Math.sin(a) * r, v + Math.cos(a) * r]
      if (free(at, 9.5)) list.push({ at, round: false, turn: facing + (random() < 0.4 ? 1.571 : 0) + (random() - 0.5) * 0.35, size: 0.8 + random() ** 2 * 0.7 })
    }
  }
  return list
})()
const houseNear = (u: number, v: number) => HOUSES.some(({ at: [a, b] }) => Math.hypot(a - u, b - v) < 5.5)

function houses({ k, at }: Work, fine: Fine) {
  const random = chance(1971)
  const sides = [9, 11, 18, 20][fine]
  k.group = 'own houses'
  for (const { at: [u, v], round, turn, size } of HOUSES) {
    const y = at(u, v)
    if (round) {
      const r = 3.1 * size
      k.lathe('drystone', u, v, [[r + 0.1, y - 1.6], [r, y + 2.4], [r - 0.06, y + 5]], ['#7c6659', '#6d594d', '#877264'][Math.floor(random() * 3)], sides)
      k.lathe('thatch', u, v, [[r - 0.2, y + 4.5], [r + 0.75, y + 4.45], [r + 0.7, y + 4.66], [r * 0.5, y + 6.5], [0.12, y + 7.7], [0.1, y + 8.05], [0, y + 8.1]], ['#8a7358', '#7b664e', '#968064'][Math.floor(random() * 3)], sides)
      for (const [a, up, w, h] of [[0, 0, 0.55, 2], [0.5, 3.1, 0.3, 0.8], [-0.7, 3.1, 0.3, 0.8]]) {
        const [p, q] = [Math.sin(turn + a), Math.cos(turn + a)]
        const on = (x: number, h0: number): Point => [u + p * (r + 0.06) + q * x, y + h0, v + q * (r + 0.06) - p * x]
        k.quad('painted', on(-w, up), on(w, up), on(w, up + h), on(-w, up + h), '#2b211c')
      }
      continue
    }
    const [wide, deep, eaves, ridge] = [4.1 * size, 2.5 * size, 2.5, 3.5]
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    const on = (x: number, h: number, z: number): Point => [u + x * c + z * s, y + h, v - x * s + z * c]
    const mud = ['#8a705c', '#7b6453', '#9a8068', '#7f908e', '#a39478'][Math.floor(random() * 5)]
    const iron = ['#a9adad', '#b8bab8', '#97938d', '#9a7b66'][Math.floor(random() * 4)]
    const walls: [number, number][] = [[-wide, deep], [wide, deep], [wide, -deep], [-wide, -deep]]
    walls.forEach(([x, z], i) => {
      const [p, q] = walls[(i + 1) % 4]
      k.quad('stucco', on(x, -1.6, z), on(p, -1.6, q), on(p, eaves, q), on(x, eaves, z), mud)
      if (i % 2) k.tri('stucco', on(x, eaves, z), on(p, eaves, q), on(x, ridge, 0), mud)
    })
    for (const side of [-1, 1]) {
      const low = (x: number, lift = 0): Point => on(x * side, eaves - 0.16 + lift, (deep + 0.45) * side)
      const high = (x: number, lift = 0): Point => on(x * side, ridge + 0.02 + lift, 0)
      k.quad('iron sheets', low(-wide - 0.4, 0.05), low(wide + 0.4, 0.05), high(wide + 0.4, 0.05), high(-wide - 0.4, 0.05), iron, [[0, 0], [wide * 2 + 0.8, 0], [wide * 2 + 0.8, 3], [0, 3]])
      k.quad('iron sheets', low(wide + 0.4), low(-wide - 0.4), high(-wide - 0.4), high(wide + 0.4), '#55504c')
    }
    for (const [x, w, h0, h1] of [[-0.5, 0.45, 0, 2], [-2.4, 0.4, 0.95, 1.7], [1.9, 0.4, 0.95, 1.7]]) k.quad('painted', on((x - w) * size, h0, deep + 0.04), on((x + w) * size, h0, deep + 0.04), on((x + w) * size, h1, deep + 0.04), on((x - w) * size, h1, deep + 0.04), ['#3f6a72', '#4a3a2e', '#5f7d4c'][Math.floor(random() * 3)])
  }
}

/** Dry walls that hold the terraces up, each along the slope. */
function terraces({ k, at }: Work, fine: Fine) {
  k.group = 'own terraces'
  const line = (radius: number, from: number, to: number, wave: number) => {
    const n = Math.max(4, Math.round((to - from) / (fine > 1 ? 4 : 9)))
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = mix(from, to, i / n)
      return spotAt(a, radius + rough(a / 14, wave, 1, 3) * radius * 0.16)
    }).flat()
  }
  // the one by the rock on the north side is the highest, and is seen from everywhere
  alongLine(k, 'drystone', line(41, -32, 96, 1), at, { high: 1.15, thick: 0.6, colour: '#7a695c', foot: 0.9, step: 3 })
  for (let i = 0; i < 11; i++) {
    const radius = 66 + i * 10
    const from = -50 + (i * 137.5) % 290
    const to = from + 62 + (i * 29) % 30
    alongLine(k, 'drystone', line(radius, from, to, radius), at, { high: 0.8, thick: 0.6, colour: '#74655a', foot: 0.8, step: 9 })
  }
}

/** The storm that has just gone over, hanging before the mountains in the east. */
function rain(sheets: Sheets, zero: number) {
  sheets.group = 'rain'
  for (const [from, to, far, strong] of [[-6, 46, 5200, 0.95], [30, 88, 4300, 0.8], [70, 118, 6200, 0.7]]) sheets.net('jet', 5, 21, (i, j) => {
    const [u, v] = spotAt(mix(from, to, j / 20), far)
    return [u, zero + mix(-300, 2300, i / 4), v]
  }, (i, j) => [j / 20, i / 4, strong])
}

/** The last of it runs off the new boards, and none of it on the church. */
function drops(sheets: Sheets, zero: number) {
  sheets.group = 'drops'
  const out = SPAN + 0.44
  for (const [from, to] of [[[-out, -GABLE], [-out, -6.5]], [[out, -GABLE], [out, -out]], [[out, -out], [GABLE, -out]], [[6.5, out], [GABLE, out]]] as const) sheets.net('jet', 2, 9, (i, j) => {
    const [u, v] = [mix(from[0], to[0], j / 8), mix(from[1], to[1], j / 8)]
    const foot = Math.max(Math.abs(u), Math.abs(v)) > PIT ? rockAt(u, v) : FLOOR
    return [u, zero + (i ? EAVES - 0.15 : foot), v]
  }, (i, j) => [j / 8 * Math.hypot(to[0] - from[0], to[1] - from[1]) / 2.5, i, 2])
}

export function around(work: Work, sheets: Sheets, zero: number, fine: Fine) {
  ringWall(work, zero, fine)
  terraces(work, fine)
  houses(work, fine)
  trees(work, fine)
  grass(work, zero, fine)
  farFields(sheets, work, fine)
  rain(sheets, zero)
  if (fine > 2) drops(sheets, zero)
}

interface Field { at: Spot; /** Radians its length lies round from u. */ turn: number; long: number; deep: number; sort: 'ploughed' | 'young' | 'stubble' }
/** The fields: strips that lie along the slope between the walls of the terraces, rank above rank, and no two as long. */
const FIELDS: readonly Field[] = (() => {
  const random = chance(88)
  const list: Field[] = []
  for (let radius = 58; radius < 430; radius *= 1.135) {
    const deep = radius * 0.1
    for (let bearing = random() * 20; bearing < 352;) {
      const long = 20 + random() * 26 + radius * 0.1
      const wide = long / radius * 57.3
      const middle = bearing + wide / 2
      bearing += wide + 1.5 + random() * (random() < 0.3 ? 34 : 5)
      const at = spotAt(middle, radius + rough(middle / 14, 1, radius, 3) * radius * 0.12)
      if (houseNear(...at) || byTrench(...at).apart < 14) continue
      list.push({ at, turn: (middle - 10) * Math.PI / 180 + (random() - 0.5) * 0.12, long, deep: deep * (0.72 + random() * 0.24), sort: (['ploughed', 'young', 'stubble', 'young', 'ploughed'] as const)[Math.floor(random() * 5)] })
    }
  }
  return list
})()
const SOWN = { ploughed: ['#654536', '#70503d', '#583f33'], young: ['#6d8038', '#7c8c40', '#5f7634'], stubble: ['#9a8350', '#8c7a4c', '#a08c5a'] }
/** The square that is painted finely reaches so far from the middle; fields beyond are laid on the land as cloths of their own. */
const PAINTED = 138

function farFields(sheets: Sheets, { at }: Work, fine: Fine) {
  sheets.group = 'own fields'
  const step = fine > 1 ? 5 : 11
  /** The way straight up the hill, not minding its every hump, and how steep it is. */
  const uphill = (u: number, v: number): [Spot, number] => {
    const [p, q] = [at(u + 14, v) - at(u - 14, v), at(u, v + 14) - at(u, v - 14)]
    const long = Math.hypot(p, q) || 1
    return [[p / long, q / long], long / 28]
  }
  const grass = tone('#77673f')
  for (const [n, { at: middle, turn, long, deep, sort }] of FIELDS.entries()) {
    if (Math.max(Math.abs(middle[0]), Math.abs(middle[1])) < PAINTED) continue
    if (uphill(...middle)[1] > 0.8) continue
    // each is a stair of narrow strips, as the oxen plough along the slope and never up it
    const strips = Math.max(2, Math.round(deep / 8))
    const half = Math.max(3, Math.round(long * 0.62 / step))
    const along: Spot[] = []
    /** Which way it runs at a spot: level, or where there is no slope to follow as the others lie. */
    const wayAt = (u: number, v: number) => {
      const [[p, q], tilt] = uphill(u, v)
      const level = Math.atan2(-p, q)
      return turn + (level + Math.round((turn - level) / Math.PI) * Math.PI - turn) * Math.min(1, tilt / 0.06)
    }
    const over: Spot = [Math.sin(wayAt(...middle)), -Math.cos(wayAt(...middle))]
    for (const side of [-1, 1]) {
      let [u, v] = middle
      for (let i = 0; i <= half; i++) {
        if (i || side > 0) along[half + side * i] = [u, v]
        const way = wayAt(u, v)
        u += Math.cos(way) * step * side
        v += Math.sin(way) * step * side
      }
    }
    for (let strip = 0; strip < strips; strip++) {
      const colour = tone(SOWN[strip % 3 === 2 ? 'stubble' : sort][(n + strip) % 3], 0.92)
      const [from, to] = [0.5 * noise(n * 7.7, strip * 1.9, 3) * half, 2 * half - 0.5 * noise(n * 5.3, strip * 2.7, 8) * half]
      const spot = (i: number, j: number): Point => {
        const t = from + (to - from) * j / (2 * half)
        const [a, b] = [along[Math.floor(t)], along[Math.min(2 * half, Math.floor(t) + 1)]]
        const by = t % 1
        const ends = Math.min(1, j / 2, (2 * half - j) / 2)
        const out = (strip - strips / 2 + 0.5) * 8 + (i / 2 - 0.5) * 6.6 * (0.25 + 0.75 * ends) + Math.sin(t * step / 13 + n) * 0.9 + (noise(t * 0.5, strip * 3 + i, n) - 0.5) * 1.6
        const [p, q] = [a[0] + (b[0] - a[0]) * by + over[0] * out, a[1] + (b[1] - a[1]) * by + over[1] * out]
        return [p, at(p, q) + 0.35, q]
      }
      sheets.net('soft', 3, 2 * half + 1, (i, j) => spot(i, j), (i, j) => between(between(colour, grass, j === 0 || j === 2 * half ? 0.75 : i === 1 ? 0 : 0.35), [0, 0, 0], 0.22 * noise(n * 3.1 + i, j * 0.8, strip)))
    }
  }
}

/** Red earth with the short new green of June coming up through it, the fields, the paths and the stones. */
export function paintAround(pen: Pen) {
  const random = chance(4)
  const blot = (u: number, v: number, r: number, colour: string, flat = 0.5 + random() * 0.4) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(u, v, r, r * flat, random() * 3, 0, 7)
    pen.fill()
  }
  const anywhere = () => (random() - 0.5) * 300
  for (let i = 0; i < 1500; i++) blot(anywhere(), anywhere(), 3 + random() * 9, ['rgba(134,92,68,.28)', 'rgba(112,76,56,.26)', 'rgba(148,110,82,.24)'][i % 3])
  // grass in tufts that run together where the soil is deep
  for (let i = 0; i < 42000; i++) {
    const [u, v] = [anywhere(), anywhere()]
    const green = noise(u / 17, 2, v / 17) * 0.65 + noise(u / 5, 7, v / 5) * 0.35
    if (green + random() * 0.34 < 0.4) continue
    blot(u, v, 0.3 + random() ** 2 * 1.5, ['rgba(106,128,52,.5)', 'rgba(124,140,62,.45)', 'rgba(90,110,46,.45)', 'rgba(150,142,76,.35)'][i % 4])
  }
  for (const [n, { at, turn, long, deep, sort }] of FIELDS.entries()) {
    if (Math.max(Math.abs(at[0]), Math.abs(at[1])) > 175 || Math.hypot(...at) < 50) continue
    pen.save()
    pen.translate(...at)
    pen.rotate(turn)
    const edge = (out: number) => {
      pen.beginPath()
      for (let i = 0; i <= 40; i++) {
        const a = i / 40 * Math.PI * 2
        const by = 1 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2
        pen.lineTo(Math.cos(a) * by * (long / 2 + out) + Math.sin(a * 3 + n) * 0.5, Math.sin(a) * by * (deep / 2 + out) + Math.sin(Math.cos(a) * long / 9 + n) * 0.5)
      }
      pen.closePath()
    }
    edge(0.5)
    pen.fillStyle = 'rgba(92,72,48,.5)'
    pen.fill()
    edge(0)
    pen.globalAlpha = 0.88
    pen.fillStyle = SOWN[sort][n % 3]
    pen.fill()
    pen.clip()
    pen.globalAlpha = 1
    for (let i = 0; i < long * deep / 9; i++) blot((random() - 0.5) * long, (random() - 0.5) * deep, 0.6 + random() * 2, random() < 0.5 ? 'rgba(40,24,16,.09)' : 'rgba(214,178,128,.08)')
    // furrows, or rows of seed, which an ox drew and not a ruler
    const [step, dark, pale] = sort === 'ploughed' ? [0.62, 'rgba(52,28,20,.5)', 'rgba(170,112,82,.3)'] : sort === 'young' ? [0.8, 'rgba(112,72,46,.34)', 'rgba(150,166,84,.25)'] : [1, 'rgba(112,82,50,.3)', 'rgba(198,176,120,.25)']
    for (let y = -deep / 2; y < deep / 2; y += step) for (const [shift, colour] of [[0, dark], [0.24, pale]] as const) {
      pen.beginPath()
      for (let x = -long / 2; x <= long / 2 + 2; x += 3) pen.lineTo(x, y + shift + Math.sin(x / 9 + n) * 0.5 + (random() - 0.5) * 0.12)
      pen.strokeStyle = colour
      pen.lineWidth = step * 0.34
      pen.stroke()
    }
    pen.restore()
  }
  pen.lineCap = pen.lineJoin = 'round'
  // the paths by which everybody comes, red with the dust of the rock
  const paths = [233, 282, 330, 35, 118].map((bearing, n) => Array.from({ length: 8 }, (_, i) => spotAt(bearing + Math.sin(i * 1.4 + n * 2) * (n && 7), 31 + i * 17)))
  for (const [wide, colour] of [[3.6, 'rgba(128,80,56,.35)'], [2.3, 'rgba(160,102,74,.75)'], [1.1, 'rgba(188,134,102,.7)']] as const) for (const path of paths) {
    pen.beginPath()
    pen.moveTo(...path[0])
    for (let i = 1; i < path.length - 1; i++) pen.quadraticCurveTo(...path[i], (path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2)
    pen.lineTo(...path[path.length - 1])
    pen.strokeStyle = colour
    pen.lineWidth = wide
    pen.stroke()
  }
  // a trodden yard about each house
  for (const { at: [u, v] } of HOUSES) if (Math.max(Math.abs(u), Math.abs(v)) < 150) for (let i = 0; i < 16; i++) blot(u + (random() - 0.5) * 9, v + (random() - 0.5) * 9, 2 + random() * 2.4, 'rgba(168,112,82,.3)')
  // bare earth in a ring where the rock goes under, and stones everywhere
  for (let i = 0; i < 420; i++) {
    const a = i / 420 * 6.283
    const r = rockReach(Math.sin(a), Math.cos(a)) + random() * 2.4
    blot(Math.sin(a) * r, Math.cos(a) * r, 1 + random() * 1.4, 'rgba(150,98,72,.3)')
  }
  for (let i = 0; i < 3600; i++) {
    const [u, v, r] = [anywhere(), anywhere(), 0.1 + random() ** 4 * 0.5]
    blot(u + 0.1, v + 0.12, r * 1.15, 'rgba(40,24,18,.5)')
    blot(u, v, r, ['#8b7b6e', '#a39284', '#75645a'][i % 3])
  }
  for (const [, bearing, far, high] of TREES) shade(pen, ...spotAt(bearing, far), high * 0.45)
}

import type { Point } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { burn } from './burn'
import { smooth } from '../../kit/noise'
import { turf } from './links'
import { BRIDGE, WATER } from './measures'

const { at: [BU, BV], half: HALF, wide: WIDE, way, high: HIGH } = BRIDGE
const [P, Q] = [Math.sin(way * Math.PI / 180), -Math.cos(way * Math.PI / 180)]
/** How far along it the walls reach, how thick they are, and the arch: half its width, and how far its crown is over the turf. */
const [REACH, THICK, ARCH, CROWN] = [3.9, 0.32, 1.52, 0.5]
const SPRING = -WATER - 0.1
/** The thickness of the ring round the arch. */
const RING = 0.27
const STONES = ['#a8a394', '#918c80', '#b6b09f', '#7f7b71', '#9d988a', '#bdb7a6', '#77746c', '#a89e88', '#8e8b80']
const FLAGS = ['#bcb29b', '#c8bea8', '#b0a690', '#a9a294']
const MORTAR = '#8a806c'

/** It has sagged a little in seven hundred years, more on one side of its crown than on the other. */
const sag = (x: number) => -0.07 * Math.exp(-(((x - 0.9) / 1.1) ** 2)) + 0.025 * Math.sin(x * 2.1 + 0.6)
/** The walkway over the turf: steep at both ends and gentle on top. Then the top of its walls, highest over the arch. */
const deck = (x: number) => (HIGH - 0.6) * Math.cos(Math.min(1, Math.abs(x) / HALF) * Math.PI / 2) ** 1.25 + sag(x) * smooth(HALF, 2.5, Math.abs(x))
const top = (x: number) => deck(x) + 0.47 * Math.max(0, 1 - (Math.abs(x) / REACH) ** 3.4)
/** The edge of the arch, and of anything so much wider: how high it is at an x, and how far out at a height. */
const hollow = (x: number, more = 0) => (Math.abs(x) < ARCH + more ? SPRING + (CROWN - SPRING + more) * Math.sqrt(1 - (x / (ARCH + more)) ** 2) : -9)
const aside = (y: number, more: number) => (y < SPRING ? ARCH + more : (ARCH + more) * Math.sqrt(Math.max(0, 1 - ((y - SPRING) / (CROWN - SPRING + more)) ** 2)))

/** The little old bridge over the burn: one arch of rough flat stones, low walls that die away at their ends, and flags worn pale. */
export function bridge(work: Work) {
  const { k, detail } = work
  const random = chance(700)
  const ground = (turf(BU - P * 5, BV - Q * 5) + turf(BU + P * 5, BV + Q * 5)) / 2
  /** From along it, up, and aside of it. */
  const at = (x: number, y: number, z: number): Point => [BU + P * x - Q * z, ground + y, BV + Q * x + P * z]
  const fine = detail.mouldings
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]
  const wild = (by: number) => (random() - 0.5) * by

  // what holds the stones: a body of old mortar, a little within their faces
  k.group = 'own bridge'
  const N = fine ? 44 : 22
  const xs = Array.from({ length: N + 1 }, (_, i) => -HALF + 2 * HALF * i / N)
  xs.slice(1).forEach((b, i) => {
    const a = xs[i]
    const low = (x: number) => Math.max(SPRING - 0.5, hollow(x))
    for (const side of [-1, 1]) {
      const z = side * WIDE
      const face = (y0: (x: number) => number, y1: (x: number) => number, d: number, way: number, colour: string) => {
        const [p, q] = way > 0 ? [a, b] : [b, a]
        k.quad('worn', at(p, y0(p), d), at(q, y0(q), d), at(q, y1(q), d), at(p, y1(p), d), colour)
      }
      face(low, top, z, side, MORTAR)
      if (Math.abs((a + b) / 2) < REACH) face(deck, top, z - side * THICK, -side, MORTAR)
    }
    if (Math.abs(a) < ARCH + 0.3 && Math.abs(b) < ARCH + 0.3) k.quad('fieldstone', at(b, Math.max(SPRING - 0.5, hollow(b)), WIDE), at(a, Math.max(SPRING - 0.5, hollow(a)), WIDE), at(a, Math.max(SPRING - 0.5, hollow(a)), -WIDE), at(b, Math.max(SPRING - 0.5, hollow(b)), -WIDE), '#6d6452')
    k.quad('worn', at(a, deck(a) - 0.02, WIDE), at(b, deck(b) - 0.02, WIDE), at(b, deck(b) - 0.02, -WIDE), at(a, deck(a) - 0.02, -WIDE), '#857b64')
  })

  /** One stone of four corners in a plane, its edges worn round: a face, and slopes that go back into the mortar. */
  const stone = (spot: (x: number, y: number, out: number) => Point, given: readonly (readonly [x: number, y: number])[], out: number, colour: string, edge = 0.016) => {
    // a side that has shrunk to nothing comes last, as a face takes its bearings from the first corner
    const corners = Math.hypot(given[3][0] - given[0][0], given[3][1] - given[0][1]) < 0.02 ? [given[1], given[2], given[3], given[0]] : given
    const [mx, my] = [0, 1].map((i) => corners.reduce((sum, each) => sum + each[i], 0) / 4)
    const size = Math.min(Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]), Math.hypot(corners[3][0] - corners[0][0], corners[3][1] - corners[0][1]))
    const k0 = Math.min(0.32, edge / Math.max(0.02, size))
    const tilt = [wild(0.02), wild(0.02), wild(0.02), wild(0.02)]
    const inner = corners.map(([x, y], i) => spot(x + (mx - x) * k0, y + (my - y) * k0 * 1.3, out + tilt[i]))
    const outer = corners.map(([x, y]) => spot(x, y, -0.015))
    k.quad('worn', inner[0], inner[1], inner[2], inner[3], colour)
    for (let i = 0; i < 4; i++) k.quad('worn', outer[i], outer[(i + 1) % 4], inner[(i + 1) % 4], inner[i], colour)
  }
  /** A wall of them between two heights, in courses that lie level whatever the top does. */
  const walling = (side: number, z: number, low: (x: number) => number, arch: boolean) => {
    const spot = (x: number, y: number, out: number) => at(side > 0 ? x : -x, y, z + side * out)
    const S = (x: number) => (side > 0 ? x : -x)
    const thin = fine ? 1 : 2
    for (let y = arch ? SPRING - 0.3 : 0; y < HIGH;) {
      const h = (0.05 + random() ** 1.3 * 0.13) * thin
      for (let x = -REACH - 0.5 - random() * 0.3; x < REACH + 0.5;) {
        const w = (0.14 + random() ** 1.4 * 0.42) * (thin > 1 ? 1.5 : 1)
        let [a, b] = [x, x + w]
        x = b
        const m = y + h / 2
        if (arch) { // stones that meet the ring of the arch end at it
          const e = aside(m, RING)
          if (m < CROWN + RING && Math.abs(a) < e && Math.abs(b) < e) continue
          if (m < CROWN + RING) { if (a < 0 && b > -e && a < -e) b = -e; else if (b > 0 && a < e && b > e) a = e }
          if (b - a < 0.06) continue
        }
        const c = ([[a, y], [b, y], [b, y + h], [a, y + h]] as const).map(([p, q]): [number, number] => [p + wild(0.05), Math.max(low(S(p)), Math.min(q + wild(0.045), top(S(p)) - 0.03))])
        if (c[2][1] - c[1][1] < 0.02 && c[3][1] - c[0][1] < 0.02) continue
        stone(spot, c, 0.012 + random() ** 2 * 0.045, m < 0.05 && random() < 0.45 ? '#7d8060' : pick(STONES))
      }
      y += h
    }
  }
  for (const side of [-1, 1]) {
    const z = side * WIDE
    walling(side, z, () => SPRING - 0.4, true)
    walling(-side, z - side * THICK, deck, false)
    // the ring of the arch: thin stones on edge, no two alike
    const spot = (x: number, y: number, out: number) => at(side > 0 ? x : -x, y, z + side * out)
    for (let t = -0.05; t < Math.PI + 0.02;) {
      const d = (fine ? 0.07 : 0.16) + random() * 0.055
      const on = (angle: number, more: number): [number, number] => [-Math.cos(angle) * (ARCH + more), SPRING + Math.sin(angle) * (CROWN - SPRING + more)]
      const long = RING + wild(0.09)
      const s = t + d - 0.006
      stone(spot, [on(s, 0), on(s, long), on(t, long), on(t, 0)].reverse() as [number, number][], 0.055 + random() * 0.035, pick(STONES))
      t += d
    }
    // flat stones laid along the top, worn by everybody who has sat there
    for (let x = -REACH + 0.06; x < REACH - 0.06;) {
      const w = Math.min(REACH - 0.05 - x, ((fine ? 0.22 : 0.5) + random() * 0.34) * (Math.abs(x) > 2.4 ? 0.75 : 1))
      const colour = pick(STONES)
      const [h, a, b] = [0.055 + random() * 0.03, x + 0.008, x + w - 0.008]
      const [z0, z1] = [z + 0.05 * side + wild(0.03), z - side * (THICK + 0.045) + wild(0.03)]
      const [p, q] = side > 0 ? [z0, z1] : [z1, z0]
      const up = (s: number, v: number, y: number, inset: number) => at(s + (s === a ? inset : -inset), top(s) - 0.035 + y, v + (v === p ? -inset : inset))
      const lid = ([[a, p], [b, p], [b, q], [a, q]] as const)
      const roof = lid.map(([s, v]) => up(s, v, h + wild(0.015), 0.03))
      const rim = lid.map(([s, v]) => up(s, v, 0, 0))
      const belly = lid.map(([s, v]) => up(s, v, h * 0.55, 0))
      k.quad('worn', roof[0], roof[1], roof[2], roof[3], colour)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        k.quad('worn', belly[i], belly[j], roof[j], roof[i], colour)
        k.quad('worn', rim[i], rim[j], belly[j], belly[i], colour)
      }
      x += w
    }
  }
  // worn flags over the crown, small on top, fewer and larger at its feet
  for (let x = -HALF - 0.35; x < HALF + 0.3;) {
    const far = Math.min(1, Math.abs(x) / HALF)
    const w = 0.24 + far * 0.42 + random() * 0.14
    const wide = Math.abs(x + w / 2) > REACH ? WIDE + 0.08 : WIDE - THICK + 0.02
    const cuts = far > 0.8 ? [wild(0.5)] : random() < 0.5 ? [-wide * 0.36 + wild(0.2), wide * 0.36 + wild(0.2)] : [wild(0.6)]
    const edges = [-wide + wild(far * 0.2), ...cuts, wide + wild(far * 0.2)]
    const g = 0.012
    edges.slice(1).forEach((z1, i) => {
      const z0 = edges[i]
      const [a, b] = [x + g + wild(0.03), x + w - g + wild(0.03)]
      const colour = pick(FLAGS)
      const hollowed = (z: number) => -0.035 * (1 - (z / wide) ** 2) // the middle is worn down
      const c = ([[a, z1 - g], [b, z1 - g], [b, z0 + g], [a, z0 + g]] as const)
      const h = 0.02 + random() * 0.018
      const sunk = (s: number) => (Math.abs(s) > HALF ? -0.03 * (Math.abs(s) - HALF) * 10 : 0)
      const up = c.map(([s, z]) => at(s + (s === a ? 0.025 : -0.025), deck(s) + h + hollowed(z) + sunk(s), z + (z > (z0 + z1) / 2 ? -0.025 : 0.025)))
      const down = c.map(([s, z]) => at(s, deck(s) - 0.03 + hollowed(z) + sunk(s), z))
      k.quad('worn', up[0], up[1], up[2], up[3], colour)
      for (let n = 0; n < 4; n++) k.quad('worn', down[n], down[(n + 1) % 4], up[(n + 1) % 4], up[n], colour)
    })
    x += w
  }
  // what the four friends would rather not see: the card, face down under a pencil on the wall
  const on = (x: number, y: number, z: number) => at(x, top(x) + y, WIDE - THICK / 2 + z)
  const plate = (x: number, [a, b]: readonly [number, number], y0: number, y1: number, colour: string) => {
    const c = ([[-a, b], [a, b], [a, -b], [-a, -b]] as const)
    k.quad('painted', on(x + c[0][0], y1, c[0][1]), on(x + c[1][0], y1, c[1][1]), on(x + c[2][0], y1, c[2][1]), on(x + c[3][0], y1, c[3][1]), colour)
    c.forEach(([p, q], i) => {
      const [r, s] = c[(i + 1) % 4]
      k.quad('painted', on(x + p, y0, q), on(x + r, y0, s), on(x + r, y1, s), on(x + p, y1, q), colour)
    })
  }
  plate(-1.1, [0.11, 0.075], 0.03, 0.065, '#ece7d8')
  plate(-1.1, [0.085, 0.006], 0.06, 0.078, '#b9402f')

  burn(work)
}

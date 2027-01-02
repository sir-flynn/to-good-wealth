import type { Faces, Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { rect } from '../curves'
import { MARKET, STEPS } from './measures'
import { SAND } from './parts'
import { LAID, type Site } from './rise'

const [GRANITE, COPING, FLOOR] = ['#8f8b84', '#aaa59b', '#8f8b83']
const { west, east, north, south, top } = MARKET
/** Broad steps lead up from the pavement: where they begin and end along it, how many there are, and how deep each is. */
const [OPEN, TREADS, DEEP] = [[-112, -42], 8, 0.4] as const
const BACK = north + TREADS * DEEP

/** A long planter of stone, 2.4 wide, from a corner eastwards or southwards. */
const bed = (u: number, v: number, long: number, south = false) => [u, v, u + (south ? 2.4 : long), v + (south ? long : 2.4)] as const
const BEDS = [
  bed(-91, -21.5, 17), bed(-69.5, -21.5, 13.5), bed(-47.5, -21.5, 13.5, true), bed(-91, -16, 14, true), bed(-73, -3.6, 17),
  bed(-70, 20, 18), bed(-112, 6, 15), bed(-112, -18, 18, true), bed(-45.5, 6, 18, true),
]
/** Wedges of glass that give light to the shops below. */
const WEDGES = [[-86, 3, -72, 10], [-66, 3, -52, 10], [-88, 20, -74, 27]] as const
/** Where the tables of the café stand in the middle of the terrace: three rows, none of them quite straight. */
const TABLES = Array.from({ length: 15 }, (_, i): Spot => {
  const [row, place] = [i % 3, Math.floor(i / 3)]
  return [-70.4 + place * 4.5 + row * 1.3 + Math.sin(i * 2.7) * 0.7, -16.2 + row * 3 + Math.cos(i * 1.9) * 0.5]
})

/** A bench of pale timber on two stone feet, 2.4 long. */
const bench = (k: Faces) => {
  for (const u of [-0.9, 0.9]) k.box('slabs', [u - 0.18, 0, -0.24], [u + 0.18, 0.38, 0.24], GRANITE)
  for (let i = 0; i < 4; i++) k.box('painted', [-1.2, 0.38, -0.28 + i * 0.145], [1.2, 0.45, -0.16 + i * 0.145], '#8a6f52', '')
}

/** A round table with a lit glass on it, on one iron leg. */
const table = (k: Faces) => {
  k.lathe('iron', 0, 0, [[0.24, 0], [0.22, 0.03], [0.03, 0.06], [0.03, 0.7]], '#1b1c1e', 6)
  k.lathe('painted', 0, 0, [[0.4, 0.7], [0.42, 0.715], [0.42, 0.735], [0, 0.74]], '#c9c1ae', 12)
  k.lathe('shine', 0.08, 0.05, [[0.045, 0.74], [0.055, 0.8], [0.04, 0.87], [0, 0.87]], '#ffb763', 6)
}

/** A chair of bent iron and timber, its back away from v. */
const chair = (k: Faces) => {
  const leg = (u: number, v: number, high: number) => k.box('iron', [u - 0.014, 0, v - 0.014], [u + 0.014, high, v + 0.014], '#1b1c1e')
  for (const u of [-0.19, 0.19]) {
    leg(u, 0.19, 0.44)
    leg(u, -0.19, 0.86)
  }
  k.box('painted', [-0.22, 0.43, -0.21], [0.22, 0.465, 0.22], '#6e4a30', '')
  for (const y of [0.6, 0.72, 0.84]) k.box('painted', [-0.2, y - 0.035, -0.215], [0.2, y + 0.03, -0.185], '#6e4a30', '')
}

/** A tub of dark timber for a small tree. */
const tub = (k: Faces) => {
  k.box('painted', [-0.52, 0.06, -0.52], [0.52, 0.86, 0.52], '#2b332f')
  for (const y of [0.16, 0.7]) k.box('iron', [-0.535, y, -0.535], [0.535, y + 0.05, 0.535], '#17191b', '')
  k.box('painted', [-0.57, 0.84, -0.57], [0.57, 0.9, 0.57], '#38413c')
  k.quad('lead', [-0.5, 0.905, 0.5], [0.5, 0.905, 0.5], [0.5, 0.905, -0.5], [-0.5, 0.905, -0.5], '#2c241c')
}

/** A clump of tulips a good half metre across: broad leaves that bend outwards, and a cup of petals on each stem. */
function tulips(k: Faces, petal: string, heart: string, near: boolean) {
  const random = chance(petal.charCodeAt(2) * 7 + petal.charCodeAt(4))
  const n = near ? 8 : 4
  for (let i = 0; i < n; i++) {
    const [a, r] = [i * 2.4, 0.3 * Math.sqrt((i + 0.4) / n)]
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    const high = 0.34 + random() * 0.14
    for (let j = 0; j < (near ? 2 : 1); j++) { // its leaves
      const b = a + j * 2.1 + random()
      const [p, q] = [Math.sin(b), Math.cos(b)]
      const [w, l, up] = [0.045, 0.16 + random() * 0.07, 0.2 + random() * 0.1]
      const at = (out: number, y: number, side: number): Point => [u + p * out + q * side, y, v + q * out - p * side]
      const green = random() < 0.5 ? '#4f6b3a' : '#68824a'
      k.quad('petal', at(0.01, -0.06, -w * 0.5), at(0.01, -0.06, w * 0.5), at(l * 0.55, up * 0.85, w), at(l * 0.55, up * 0.85, -w), green)
      k.tri('petal', at(l * 0.55, up * 0.85, -w), at(l * 0.55, up * 0.85, w), at(l, up, 0), green)
    }
    const stem = near ? 0.008 : 0.014
    k.quad('petal', [u - stem, 0, v], [u + stem, 0, v], [u + stem, high, v], [u - stem, high, v], '#6c8648')
    const sides = near ? 4 : 3
    const turn = random() * 6
    for (let j = 0; j < sides; j++) {
      const at = (t: number, by: number, y: number): Point => [u + Math.sin(turn + t / sides * 6.2832) * by, high + y, v + Math.cos(turn + t / sides * 6.2832) * by]
      if (near) k.quad('petal', at(j, 0.018, 0), at(j + 1, 0.018, 0), at(j + 1, 0.046, 0.045), at(j, 0.046, 0.045), heart)
      k.tri('petal', at(j, 0.046, 0.045), at(j + 1, 0.046, 0.045), at(j + 0.5, 0.034, 0.115), petal)
    }
  }
}
const SORTS = [['#a81f2b', '#7d1420'], ['#e8c04a', '#c98f2c'], ['#e9e2d2', '#cfcaa8'], ['#7a3f78', '#542a58']] as const

/** The steps up from the pavement, between broad blocks that carry tubs: all but the one that stands before whoever arrives. */
function rises(k: Kit): Spot[] {
  const [from, to] = OPEN
  const flights = 4
  const each = (to - from) / flights
  const blocks: Spot[] = []
  for (let i = 0; i < TREADS; i++) k.box('wetslabs', [from, 0, north + i * DEEP], [to, 0.14 + (top - 0.14) * (i + 1) / TREADS, north + (i + 1) * DEEP + 0.02], i % 2 ? '#9a968d' : '#a19d94')
  for (let i = 0; i <= flights; i++) {
    const u = from + i * each
    k.box(SAND, [u - 1, 0, north - 0.25], [u + 1, top + 0.3, BACK + 0.2], '#96918a')
    k.box('dressed', [u - 1.1, top + 0.3, north - 0.35], [u + 1.1, top + 0.44, BACK + 0.3], COPING, '')
    if (i !== 2) blocks.push([u, (north + BACK) / 2])
  }
  return blocks
}

/** The flat roof of the market, a paved terrace a little above the street. Nothing built on it is as high as a man may reach. */
export function market({ k, many, plant, flowers, base, whole, detail }: Site) {
  k.group = 'own market'
  const foot = STEPS - 1.5
  k.quad(SAND, [west, foot, south], [east, foot, south], [east, top, south], [west, top, south], '#9b9080')
  k.quad(SAND, [west, foot, north], [west, foot, south], [west, top, south], [west, top, north], '#9b9080')
  k.quad(SAND, [east, foot, south], [east, foot, north], [east, top, north], [east, top, south], '#9b9080')
  k.quad(SAND, [east, -0.5, north], [west, -0.5, north], [west, top, north], [east, top, north], '#9a958b')
  for (let u = west + 4; u < east; u += 6.5) { // piers up the wall towards the station, with dark windows between
    k.box(SAND, [u - 0.5, foot, south], [u + 0.5, top - 0.3, south + 0.5], '#a59b8b')
    for (const y of [-10.6, -6.6, -2.6]) if (u + 6 < east) k.quad('glow', [u + 1.1, y, south + 0.03], [u + 5.4, y, south + 0.03], [u + 5.4, y + 2.3, south + 0.03], [u + 1.1, y + 2.3, south + 0.03], '#56646a')
  }
  const blocks = rises(k)
  // a low wall with a broad coping round the other sides
  const wallAt = (a: Spot, b: Spot) => {
    const [u0, u1, v0, v1] = [Math.min(a[0], b[0]) - 0.22, Math.max(a[0], b[0]) + 0.22, Math.min(a[1], b[1]) - 0.22, Math.max(a[1], b[1]) + 0.22]
    k.box(SAND, [u0, top - 0.2, v0], [u1, top + 0.72, v1], '#9d988e')
    k.box('dressed', [u0 - 0.1, top + 0.72, v0 - 0.1], [u1 + 0.1, top + 0.88, v1 + 0.1], COPING, '')
  }
  const [e, n, s, w] = [east - 0.3, north + 0.3, south - 0.3, west + 0.3]
  wallAt([w, n], [OPEN[0] - 1.2, n])
  wallAt([OPEN[1] + 1.2, n], [e, n])
  wallAt([e, n + 0.5], [e, s])
  wallAt([w, s], [e, s])
  wallAt([w, n + 0.5], [w, s])

  for (const [u0, v0, u1, v1] of WEDGES) { // low ridges of glass on a kerb of stone, lit from the shops under them
    const [low, high, m] = [top + 0.3, top + 1.3, (v0 + v1) / 2]
    k.box('dressed', [u0 - 0.3, top, v0 - 0.3], [u1 + 0.3, low, v1 + 0.3], COPING)
    const [p, q, tone] = [u0 + 2.6, u1 - 2.6, '#54666f']
    k.quad('glow', [u1, low, v0], [u0, low, v0], [p, high, m], [q, high, m], tone)
    k.quad('glow', [u0, low, v1], [u1, low, v1], [q, high, m], [p, high, m], tone)
    k.tri('glow', [u0, low, v0], [u0, low, v1], [p, high, m], tone)
    k.tri('glow', [u1, low, v1], [u1, low, v0], [q, high, m], tone)
  }
  const random = chance(1902)
  const green: Parameters<typeof flowers>[0][number][] = []
  const clumps: Stand[][] = SORTS.map(() => [])
  const further: Stand[][] = SORTS.map(() => [])
  for (const [u0, v0, u1, v1] of BEDS) {
    const rim = top + 0.5
    for (const [a, b, c, d] of [[u0, v0, u1, v0 + 0.25], [u0, v1 - 0.25, u1, v1], [u0, v0, u0 + 0.25, v1], [u1 - 0.25, v0, u1, v1]]) k.box('dressed', [a, top, b], [c, rim, d], COPING)
    k.cap('lead', rect(u0 + 0.2, v0 + 0.2, u1 - 0.2, v1 - 0.2), rim - 0.1, '#2e261e')
    // a low hedge of box inside the rim, and drifts of tulips in rows within it
    for (const [a, b, c, d] of [[u0 + 0.27, v0 + 0.27, u1 - 0.27, v0 + 0.52], [u0 + 0.27, v1 - 0.52, u1 - 0.27, v1 - 0.27], [u0 + 0.27, v0 + 0.5, u0 + 0.52, v1 - 0.5], [u1 - 0.52, v0 + 0.5, u1 - 0.27, v1 - 0.5]]) k.box('hedge', [a, rim - 0.1, b], [c, rim + 0.2, d], '#3f5a30')
    const along = u1 - u0 > v1 - v0
    const [long, wide] = along ? [u1 - u0 - 1.3, v1 - v0 - 1.3] : [v1 - v0 - 1.3, u1 - u0 - 1.3]
    const before = u0 > -92 && v0 < -10 // what whoever arrives looks down on
    const near = whole && before
    const gap = near ? (k.rich ? 0.5 : 0.68) : whole ? 0.9 : before ? 0.95 : 2.6
    const [cols, rows] = [Math.round(long / gap), Math.max(2, Math.round(wide / gap) + 1)]
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const [p, q] = [0.65 + (i + 0.5 + (random() - 0.5) * 0.5) * long / cols, 0.65 + (j + (random() - 0.5) * 0.4) * wide / (rows - 1)]
      const at: Point = along ? [u0 + p, rim - 0.09, v0 + q] : [u0 + q, rim - 0.09, v0 + p]
      const drift = Math.floor(p / 3.4 + Math.sin(u0) * 2 + (j % 2) * 0.25 + 40) % SORTS.length
      const into = near ? clumps : further
      into[drift].push({ at, turn: random() * 6.3, size: (0.9 + random() * 0.3) * (near ? 1.1 : whole || before ? 1.5 : 2) })
      if (near && (i + j) % 2) green.push({ at: [at[0], at[2]], y: base + rim - 0.1, size: 0.55, colour: random() < 0.3 ? '#8fa8c8' : '#7f9a5c' })
    }
  }
  SORTS.forEach(([petal, heart], i) => {
    many(`tulips ${petal}`, (f) => tulips(f, petal, heart, true), clumps[i], { casts: false })
    many(`further tulips ${petal}`, (f) => tulips(f, petal, heart, false), further[i], { casts: false })
  })
  flowers(green, 'hedge')
  // small trees in tubs on the blocks beside the steps, and at the end of every bed
  const ends = BEDS.map(([u0, v0, u1, v1]): Point => (u1 - u0 > v1 - v0 ? [u1 + 1.3, top, (v0 + v1) / 2] : [(u0 + u1) / 2, top, v1 + 1.3]))
  const tubs: Point[] = [...blocks.map(([u, v]): Point => [u, top + 0.44, v]), ...ends]
  many('tub', tub, tubs.map((at) => ({ at })))
  many('stem', (f) => f.lathe('trunk', 0, 0, [[0.05, 0.85], [0.035, 2]], '#5a4a38', 5), tubs.map((at) => ({ at })))
  plant('bush', tubs.map(([u, y, v]) => ({ at: [u, v], y: base + y + 1.62, high: 1.15, wide: 0.62 })), whole ? 2 : 1)
  many('bench', bench, BEDS.flatMap(([u0, v0, u1, v1]): Stand[] => {
    const along = u1 - u0 > v1 - v0
    const long = along ? u1 - u0 : v1 - v0
    const n = Math.max(1, Math.round(long / 9))
    return Array.from({ length: n }, (_, i) => {
      const s = (i + 0.5) * long / n
      return along ? { at: [u0 + s, top, v1 + 0.9] } : { at: [u0 - 0.9, top, v0 + s], turn: Math.PI / 2 }
    })
  }), { spare: 'detail' })
  if (whole || detail.shadows) many('table', table, TABLES.map(([u, v]) => ({ at: [u, top, v] })))
  if (whole) many('chair', chair, TABLES.flatMap(([u, v], i): Stand[] => Array.from({ length: 2 + i % 3 }, (_, j) => {
    const a = i * 1.3 + j * 6.2832 / (2 + i % 3) + random() * 0.3
    return { at: [u + Math.sin(a) * 0.72, top, v + Math.cos(a) * 0.72], turn: a + Math.PI + (random() - 0.5) * 0.3 }
  })))
  // the floor: bands of darker stone across pale flags, still wet
  k.group = LAID
  const bands = 7
  const step = (east - west) / bands
  for (let i = 0; i < bands; i++) {
    const u = west + i * step
    k.cap('flags', rect(u, BACK, u + 1.3, south), top, '#68666a')
    k.cap('flags', rect(u + 1.3, BACK, u + step, south), top, FLOOR)
  }
  for (const [a, b] of [[west, OPEN[0]], [OPEN[1], east]]) k.cap('flags', rect(a, north, b, BACK), top, FLOOR)
}

/** The steps from the street down to the station, in flights between three landings, under a roof of glass. */
export function steps({ k, lamp, detail }: Site) {
  const fine = detail.mouldings
  const [u0, u1] = [east + 0.8, -30.4]
  const [from, to] = [-26.6, 40]
  const flights = 4
  const landing = 2.6
  const run = (to - from - landing * flights) / flights
  const drop = -STEPS / flights
  k.group = 'own steps'
  const n = fine ? 20 : 10
  for (let f = 0; f < flights; f++) {
    const v = from + f * (run + landing)
    const y = -f * drop
    for (let i = 0; i < n; i++) k.box('slabs', [u0, y - drop - 1, v + i * run / n], [u1, y - (i + 1) * drop / (n + 1), v + (i + 1) * run / n], '#9a968d')
    k.box('slabs', [u0, y - drop - 1, v + run], [u1, y - drop, v + run + landing], '#9a968d')
    for (const u of [(u0 + u1) / 2]) { // a rail down the middle
      k.quad('railing', [u, y - drop, v + run], [u, y, v], [u, y + 1, v], [u, y - drop + 1, v + run], '#26292c', [[run, 0], [0, 0], [0, 1], [run, 1]])
    }
    // the glass over this flight, a ridge with white bars, and its posts
    const [low, rise] = [3, 1.2]
    const mid = (u0 + u1) / 2
    const [y0, y1] = [y + low, y - drop + low + 0.9]
    const end = v + run + landing
    k.quad('glassroof', [u0, y1, end], [mid, y1 + rise, end], [mid, y0 + rise, v], [u0, y0, v], '#8fa6aa')
    k.quad('glassroof', [mid, y1 + rise, end], [u1, y1, end], [u1, y0, v], [mid, y0 + rise, v], '#8fa6aa')
    k.tri('glassroof', [u0, y1, end], [u1, y1, end], [mid, y1 + rise, end], '#8fa6aa')
    for (const u of [u0 + 0.1, u1 - 0.1]) {
      k.quad('white', [u + 0.06, y0 - 0.16, v], [u + 0.06, y1 - 0.16, end], [u + 0.06, y1 + 0.02, end], [u + 0.06, y0 + 0.02, v], '#c9ccca')
      k.quad('white', [u - 0.06, y1 - 0.16, end], [u - 0.06, y0 - 0.16, v], [u - 0.06, y0 + 0.02, v], [u - 0.06, y1 + 0.02, end], '#c9ccca')
      for (const [pv, py, head] of [[v + 0.2, y - 0.3, y0], [end - 0.2, y - drop, y1]]) k.box('white', [u - 0.06, py, pv - 0.06], [u + 0.06, head, pv + 0.06], '#c9ccca')
    }
    lamp(mid, y - drop / 2 + 2.9, v + run / 2)
  }
  // the wall beside the hotel, from which its deep storeys rise
  k.box(SAND, [u1, STEPS - 1, from], [u1 + 0.35, 0.9, from + 3], '#8b7f6c')
  for (let f = 0; f < flights; f++) {
    const v = from + 3 + f * (to - from - 3) / flights
    k.box(SAND, [u1, STEPS - 2, v], [u1 + 0.35, 0.9 - (f + 0.4) * drop, v + (to - from - 3) / flights], '#8b7f6c')
  }
}

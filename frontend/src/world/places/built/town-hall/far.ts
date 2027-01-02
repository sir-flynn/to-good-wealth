import type { Point, Spot } from '../../kit/building/Faces'
import { arc, type Kit } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import { alongLine } from '../../kit/land/rows'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import type { Clear, Work } from '../kind'
import { apart, facing, plate, pointed, turned } from './draw'
import { SEA, towards } from './measures'
import { person } from './people'

// What everybody knows of the town from further off: the ruin on the cliff, the church before it and the steps up to it, the bridge, and the two
// piers with their lights. Drawn for an eye two hundred metres away or more.

const [CHURCH, ABBEY, BRIDGE]: Spot[] = [towards(51, 190), towards(82, 315), towards(208, 200)]
const [GREY, DARK, WORN] = ['#857b6a', '#6e6555', '#948a78']
const RUIN = 'rubble'

/** The line of the steps, from the end of the street to the gate of the churchyard, by shares of its length. */
const climb = (t: number): Spot => [CHURCH[0] - 30 + 22 * t * t - Math.sin(t * 3.1) * 9, -52 + (CHURCH[1] + 78) * t]

/** What of the map gives way to them. */
export const clears: readonly Clear[] = [
  { at: [ABBEY[0] - 6, ABBEY[1]], within: 52, of: ['houses', 'trees'] }, { at: CHURCH, within: 27, of: ['houses', 'trees'] }, { at: BRIDGE, within: 34, of: ['houses', 'streets'] },
  ...Array.from({ length: 9 }, (_, i): Clear => ({ at: climb(i / 8), within: 7, of: ['houses', 'trees'] })),
]

/** A piece of wall left standing, seen from both its sides, with rows of pointed openings. Its top is broken. */
function ruin(k: Kit, a: Spot, b: Spot, foot: number, top: (t: number) => number, tiers: readonly (readonly [n: number, w: number, y0: number, spring: number])[], thick = 1.5) {
  const W = wall(a, b)
  const n = k.fine ? 9 : 4
  const line = Array.from({ length: n + 1 }, (_, i): Spot => [W.length * (1 - i / n), foot + top(1 - i / n)])
  const holes = tiers.flatMap(([many, w, y0, spring]) => Array.from({ length: many }, (_, i) => pointed((i + 0.5) * W.length / many, w, foot + y0, foot + spring, k.fine ? 4 : 2)))
  plate(k, RUIN, W, [[0, foot - 3], [W.length, foot - 3], ...line], holes, -thick, 0, GREY, { edge: DARK, back: true })
}

/** A slim turret with a pointed cap. */
function pinnacle(k: Kit, [u, v]: Spot, foot: number, high: number, r: number, cap = 5) {
  k.lathe(RUIN, u, v, [[r * 1.15, foot - 3], [r * 1.1, foot + high * 0.5], [r, foot + high * 0.52], [r, foot + high], [r * 1.2, foot + high + 0.2], [r * 1.1, foot + high + 0.6], [0, foot + high + cap]], WORN, 8)
}

/** The abbey: no roof, and the sky in every window. It lies from west to east, its choir standing highest. */
function abbey({ k, at }: Work) {
  const [u, v] = ABBEY
  const y = Math.min(at(u, v), at(u - 20, v), at(u, v + 30), at(u, v - 30)) + 0.2
  k.group = 'own abbey'
  const jag = (high: number, by: number, seed: number) => (t: number) => high - by * Math.abs(Math.sin(t * 7.3 + seed)) * (0.4 + 0.6 * Math.abs(Math.sin(t * 17 + seed * 3)))
  const gable = (high: number, peak: number) => (t: number) => high + (peak - high) * Math.max(0, 1 - Math.abs(t * 2 - 1) * 1.15)
  const three = (n: number, w: number) => [[n, w, 3.2, 8.2], [n, w * 0.96, 11, 15.4], [n, w * 0.82, 18, 21.2]] as const
  // the east end of the choir: three rows of three, and a gable
  ruin(k, [u + 5.6, v - 42], [u - 5.6, v - 42], y, gable(23.5, 31), three(3, 1.9))
  for (const side of [-1, 1]) pinnacle(k, [u + side * 6, v - 42], y, 25, 1.15)
  // its north side, which still has its arches, and the aisle beside it
  ruin(k, [u - 5.6, v - 41], [u - 5.6, v - 13], y, jag(23, 1.2, 1), [[6, 3.1, 0.2, 6.2], [12, 1.1, 10.4, 12.8], [6, 1.8, 15.8, 19.4]])
  ruin(k, [u - 10.8, v - 41], [u - 10.8, v - 13], y, jag(9, 1.4, 2), [[6, 1.6, 2.6, 5.6]], 1.1)
  // the north transept
  ruin(k, [u - 24, v - 12], [u - 24, v - 1], y, gable(23, 29.5), three(3, 1.8))
  ruin(k, [u - 7, v - 1], [u - 23.4, v - 1], y, jag(22.5, 2.4, 4), [[3, 2.2, 3.5, 8], [6, 1, 11, 13.4], [3, 1.7, 16, 19.6]])
  for (const d of [-12.4, -0.8]) pinnacle(k, [u - 24.3, v + d], y, 24, 1.1, 6)
  // of the nave a length of its north wall and the corner of its west front
  ruin(k, [u - 10.6, v], [u - 10.6, v + 36], y, (t) => 11.5 - 5 * Math.abs(Math.sin(t * 8)) * t, [[8, 1.5, 3, 7]], 1.3)
  ruin(k, [u - 4.4, v + 37], [u - 11, v + 37], y, (t) => 7 + 9 * t, [[1, 2.4, 2, 7.5]])
  ruin(k, [u + 7, v + 37], [u + 3, v + 37], y, (t) => 7 - 4 * t, [])
  pinnacle(k, [u - 11.2, v + 37], y, 16, 1, 3)
  // stumps of the pillars in the grass
  for (let i = 0; i < 12; i++) k.lathe(RUIN, u + (i % 2 ? 4.5 : -4), v + 5 + Math.floor(i / 2) * 5, [[1, y - 1], [0.9, y + 0.7 + (i * 7 % 5) * 0.3], [0, y + 0.9 + (i * 7 % 5) * 0.3]], GREY, 7)
}

/** Teeth of stone along the top of a wall. */
function battlements(k: Kit, W: Wall, y: number, tone: string) {
  const n = Math.max(2, Math.round(W.length / 1.7))
  for (let i = 0; i < n; i++) k.block('ashlar', W, (i + 0.15) * W.length / n, (i + 0.75) * W.length / n, y, y + 0.75, -0.4, 0.02, tone, 'b')
}

/** The church on the cliff: low and long and dark, a squat tower in the west, and rows of square windows with white bars. */
function church({ k, at, whole }: Work) {
  const [u, v] = CHURCH
  const y = Math.min(at(u, v), at(u, v + 16), at(u, v - 16)) + 0.1
  k.group = 'own church'
  const body = (u0: number, v0: number, u1: number, v1: number, high: number, bays: number) => {
    const ring: Spot[] = [[u1, v0], [u1, v1], [u0, v1], [u0, v0]]
    ring.forEach((a, i) => {
      const W = wall(a, ring[(i + 1) % 4])
      const n = i % 2 ? 2 : bays
      k.front('ashlar', W, y - 4, y + high, Array.from({ length: n }, (_, j) => ({ s: (j + 0.5) * W.length / n, w: 1.7, y0: y + high * 0.34, y1: y + high * 0.8, nx: 4, ny: 4, dark: true, sill: false })), DARK)
      battlements(k, W, y + high, '#75684f')
    })
    k.cap('lead', rect(u0, v0, u1, v1), y + high + 0.1, '#73767a')
  }
  body(u - 9, v - 12, u + 9, v + 12, 7.4, 5)
  body(u - 4, v - 22, u + 4, v - 12, 6, 2)
  const tower = rect(u - 3.7, v + 11, u + 3.7, v + 18.4)
  const ring = [tower[1], tower[2], tower[3], tower[0]]
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % 4])
    k.face('ashlar', W, 0, W.length, y - 4, y + 14.5, 0, '#71654f')
    for (const s of [2.6, 4.8]) plate(k, 'lead', W, pointed(s, 1, y + 9.4, y + 11.6, 3), [], 0, 0.04, '#25231f', { bare: true })
    k.block('ashlar', W, -0.1, W.length + 0.1, y + 8.2, y + 8.5, -0.1, 0.14, GREY)
    k.block('ashlar', W, -0.1, W.length + 0.1, y + 14.3, y + 14.6, -0.1, 0.16, GREY)
    battlements(k, W, y + 14.6, '#75684f')
  })
  k.cap('lead', tower, y + 14.6, '#73767a')
  for (let i = 0; i < 4; i++) turned(k, 'ashlar', ring[i][0] * 0.93 + u * 0.07, ring[i][1] * 0.93 + (v + 14.7) * 0.07, [[0.35, y + 14.6], [0.3, y + 15.8], [0, y + 17.2]], GREY, 5)
  // stones in the grass all round it, leaning with the wind from the sea
  if (!whole) return
  const random = chance(199)
  for (let i = 0; i < 150; i++) {
    const [a, r] = [random() * 6.3, 15 + random() * 24]
    const [p, q] = [u + Math.sin(a) * r, v + Math.cos(a) * r * 1.2]
    if (Math.abs(p - u) < 10.5 && q > v - 24 && q < v + 20) continue
    const h = at(p, q)
    k.box('ashlar', [p - 0.38, h - 0.4, q - 0.08], [p + 0.38, h + 0.8 + random() * 0.5, q + 0.08], random() < 0.5 ? DARK : '#54493a')
  }
}

/** The hundred and ninety-nine steps, in a long bend from the end of the street up to the church, with a wall and lamps beside them. */
function steps({ k, at, whole, random }: Work) {
  k.group = 'own steps'
  const n = whole ? 199 : 50
  const way = Array.from({ length: n + 1 }, (_, i) => climb(i / n))
  way.slice(1).forEach(([u, v], i) => {
    const [a, b] = way[i]
    const long = Math.hypot(u - a, v - b)
    const [p, q] = [(v - b) / long * 1.5, -(u - a) / long * 1.5]
    const y = Math.max(at(u, v), at(a, b)) + 0.35
    const four: [Point, Point, Point, Point] = [[a + p, y, b + q], [a - p, y, b - q], [u - p, y, v - q], [u + p, y, v + q]]
    facing(k, 'concrete', four, i % 2 ? '#aea48f' : whole ? '#8f8571' : '#a29883', [0, 1, 0]) // told apart from above by their wear
    facing(k, 'concrete', [four[0], four[1], [four[1][0], y - 0.9, four[1][2]], [four[0][0], y - 0.9, four[0][2]]], '#776c5a', [a - u, 0, b - v])
  })
  if (whole) for (const [t, up] of [[0.2, 1], [0.21, 1], [0.37, 0], [0.5, 1], [0.62, 1], [0.63, 1], [0.64, 1], [0.78, 0], [0.9, 0], [0.91, 0]] as const) { // those who climb them, and count
    const [[u, v], [p, q]] = [climb(t), climb(t + 0.02)]
    const turn = Math.atan2(p - u, q - v) + (up ? 0 : Math.PI)
    person(k, { at: [u + (random() - 0.5) * 2, v], y: at(u, v) + 0.35, turn, pose: 'walk' }, random, 5)
  }
  for (const side of [-1, 1]) alongLine(k, 'rubble', Array.from({ length: 23 }, (_, i) => climb(i / 22)).flatMap(([u, v]) => [u + side * 1.9, v]), at, { high: 1.15, thick: 0.35, colour: '#8b7d66', step: 6, foot: 0.8 })
}

/** The low bridge that swings open for the boats: two leaves, white and dark blue, between round piers of stone. */
function bridge({ k }: Work) {
  const [u, v] = BRIDGE
  const y = SEA + 4.2
  k.group = 'own bridge'
  const [half, w] = [37, 4.2]
  k.box('paving', [u - w, y - 0.5, v - half], [u + w, y, v + half], '#6b6964', '')
  for (const side of [-1, 1]) {
    const W = side > 0 ? wall([u + w, v - half], [u + w, v + half]) : wall([u - w, v + half], [u - w, v - half])
    k.block('painted', W, 0, W.length, y - 1.1, y - 0.1, 0, 0.16, '#22385a')
    k.block('painted', W, 0, W.length, y + 1, y + 1.12, -0.06, 0.08, '#dedcd2', '')
    k.quad('railing', W.at(W.length, y, 0), W.at(0, y, 0), W.at(0, y + 1.05, 0), W.at(W.length, y + 1.05, 0), '#dcdad0', [[W.length, 0], [0, 0], [0, 1], [W.length, 1]])
    for (let s = 1; s < W.length; s += 6) k.block('painted', W, s - 0.15, s + 0.15, y - 0.2, y + 1.4, -0.12, 0.14, '#dedcd2')
  }
  for (const [d, r] of [[-16, 6.4], [16, 6.4]] as const) turned(k, 'ashlar', u, v + d, [[r + 0.5, SEA - 5], [r, SEA + 1], [r, y - 1.2], [r + 0.3, y - 1.1], [r + 0.3, y - 0.6], [0, y - 0.6]], '#8f8774', 20)
  for (const d of [-half, half]) k.box('ashlar', [u - 6, SEA - 4, v + d - 4], [u + 6, y - 0.05, v + d + 4], '#8f8774')
  // the keeper's cabin
  k.box('painted', [u + w - 0.2, y, v - 18], [u + w + 2.6, y + 2.8, v - 14.5], '#dedcd2')
  k.box('lead', [u + w - 0.5, y + 2.8, v - 18.3], [u + w + 2.9, y + 3.05, v - 14.2], '#22385a', '')
}

/** Two long piers of stone that bend towards one another, each with a light on a tall round tower. */
function piers({ k }: Work) {
  k.group = 'own piers'
  const line = (from: Spot, to: Spot, bend: number, n = 8): Spot[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI) * bend]
  })
  const top = SEA + 5
  const level = () => SEA
  const [west, east] = [towards(343, 590), towards(353, 610)]
  for (const [foot, end, bend, high, r] of [[[-345, 185], west, 18, 23, 2.5], [[-330, -48], east, -12, 15, 2]] as const) {
    alongLine(k, 'ashlar', line(foot, end, bend).flat(), level, { high: top - SEA, thick: 11, colour: '#8c8370', step: 90, foot: 6 })
    const out: Spot = [end[0] * 1.24, end[1] + Math.sign(bend) * 9]
    alongLine(k, 'ashlar', [...end, ...out], level, { high: 4.2, thick: 6, colour: '#7f7868', step: 90, foot: 6 })
    turned(k, 'ashlar', ...end, [[r * 1.7, top - 0.5], [r * 1.7, top + 1.6], [r * 1.15, top + 1.8], [r, top + high * 0.8], [r * 1.35, top + high * 0.82], [r * 1.35, top + high * 0.87]], '#b9a987', 14)
    turned(k, 'curtain', ...end, [[r * 0.72, top + high * 0.87], [r * 0.72, top + high * 0.97]], '#8fa4ab', 10)
    turned(k, 'lead', ...end, [[r * 0.85, top + high * 0.97], [r * 0.5, top + high * 1.05], [0, top + high * 1.1]], '#4f5a52', 10)
    turned(k, 'painted', ...out, [[1.2, SEA + 4], [1, SEA + 11], [0, SEA + 12]], bend > 0 ? '#3f6b4c' : '#8c2c26', 8)
  }
}

/** The great pale crescent on top of the west bank. */
function crescent({ to, at, whole }: Work) {
  const middle = towards(286, 455)
  const [walls, roofs] = [new Mass(true), new Mass()]
  const aim = Math.atan2(-middle[0], -middle[1])
  const n = 10
  const [front, back] = [arc(middle, 52, aim - 0.95, aim + 0.95, n), arc(middle, 66, aim - 0.95, aim + 0.95, n)]
  for (let i = 0; i < n; i++) {
    const y = Math.min(at(...front[i]), at(...back[i])) + 0.3
    const high = 14.5
    const pale = ['#d8cfb8', '#d3cab4', '#dbd3be'][i % 3]
    const ring: Spot[] = [front[i], back[i], back[i + 1], front[i + 1]]
    ring.forEach((a, j) => {
      const b = ring[(j + 1) % 4]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const turns = (b[0] - a[0]) * ((ring[0][1] + ring[2][1]) / 2 - a[1]) - (b[1] - a[1]) * ((ring[0][0] + ring[2][0]) / 2 - a[0]) > 0
      const [p, q] = turns ? [a, b] : [b, a]
      walls.wall(p, q, y - 6, y, y + high, pale, [long / 3, high / 4, 4, 9 + i])
    })
    const mid = (j: number): Point => [(front[j][0] + back[j][0]) / 2, y + high + 4, (front[j][1] + back[j][1]) / 2]
    const low = ([p, q]: Spot): Point => [p, y + high, q]
    for (const [a, b, c, d] of [[low(front[i]), low(front[i + 1]), mid(i + 1), mid(i)], [low(back[i + 1]), low(back[i]), mid(i), mid(i + 1)]]) {
      const up = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2])
      roofs.face(up > 0 ? [a, b, c, d] : [b, a, d, c], '#62666b')
    }
  }
  to.add(walls.shape()!, { name: 'own crescent walls', frame: 'building', finish: 'facade', casts: false, receives: whole })
  to.add(roofs.shape()!, { name: 'own crescent roofs', frame: 'building', finish: 'slate', casts: false })
}

/** Gorse and thorn on the slope between the last houses and the top, and the wall along it. */
function cliff(work: Work) {
  const random = chance(657)
  const bushes: { at: Spot; high: number; wide: number }[] = []
  for (let i = 0; bushes.length < (work.whole ? 130 : 46) && i < 900; i++) {
    const [u, v] = [-190 + random() * 400, -96 - random() ** 0.7 * 120]
    if (Math.hypot(u - CHURCH[0], (v - CHURCH[1]) * 0.8) < 34 || climb(Math.min(1, Math.max(0, (v + 52) / (CHURCH[1] + 78))))[0] - u > -5 && climb(Math.min(1, Math.max(0, (v + 52) / (CHURCH[1] + 78))))[0] - u < 5) continue
    bushes.push({ at: [u, v], high: 1.1 + random() * 1.6, wide: 1.3 + random() * 1.8 })
  }
  work.plant('bush', bushes, 0)
  work.k.group = 'own cliff'
  // gardens and grazing, each behind its hedge
  const hedge = (line: readonly Spot[]) => alongLine(work.k, 'hedge', line.flat(), work.at, { high: 1.5, thick: 1.1, colour: '#4c5c30', step: work.whole ? 7 : 20 })
  for (const v of [-98, -128]) hedge(Array.from({ length: 13 }, (_, i): Spot => [-96 + i * 24, v - Math.sin(i * 0.9) * 4]))
  for (let i = 0; i < 6; i++) hedge([[-84 + i * 44, -98], [-82 + i * 44 + (i % 2) * 5, -128]])
  for (let i = 0; i < 4; i++) hedge([[-58 + i * 55, -128], [-54 + i * 55, -192]])
  alongLine(work.k, 'rubble', Array.from({ length: 15 }, (_, i) => [-62 + i * 18, -196 - Math.sin(i * 0.7) * 7]).flat(), work.at, { high: 1.3, thick: 0.5, colour: '#7d725e', step: 18 })
}

export function far(work: Work) {
  cliff(work)
  apart(work, 'own far', (k) => { for (const each of [abbey, church, steps, bridge, piers]) each({ ...work, k }) })
  crescent(work)
}

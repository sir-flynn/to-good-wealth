import type { Point, Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import type { Kind } from '../../kit/plants/kinds'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import type { Clear, Work } from '../kind'
import { towards } from './measures'

// What stands round the school: the pale hotels across the street, a block of flats, and the small cluster of Kigali's towers on its ridge.
// Nothing on them says whose they are.

type Box = readonly [u0: number, v0: number, u1: number, v1: number]
const about = ([u, v]: Spot, wide: number, deep: number): Box => [u - wide / 2, v - deep / 2, u + wide / 2, v + deep / 2]

const HOTEL: Box = [-62, -96, 8, -51]
const SECOND = about(towards(124, 98), 28, 33)
const FLATS = about(towards(117, 20), 30, 18)
const TOWERS = [
  { box: about(towards(398, 27), 30, 26), high: 47, colour: '#cfc6b4', glass: '#5d7683', style: 'bands' },
  { box: about(towards(425, 34.5), 27, 27), high: 56, colour: '#d9d2c2', glass: '#476a78', style: 'glass' },
  { box: about(towards(436, 42.5), 34, 22), high: 50, colour: '#b9a58a', glass: '#54707c', style: 'fins' },
] as const
/** The tallest, sea-green between cream piers, with a white lattice for a crown. */
const TALLEST = { box: about(towards(870, 357), 34, 34), high: 90 }

/** What the map has where we build them. */
export const CLEARED: readonly Clear[] = [HOTEL, SECOND, FLATS, ...TOWERS.map(({ box }) => box), TALLEST.box].map(([u0, v0, u1, v1]) => ({ ring: rect(u0 - 5, v0 - 5, u1 + 5, v1 + 5).flat(), of: ['houses', 'trees'] as const }))

interface Town { walls: Mass; roofs: Mass; work: Work }
type Side = 'front' | 'back' | 'north' | 'south'
interface Block { box: Box; storeys: number; storey: number; colour: string; bay?: number; /** Which sides have balconies all along. */ balconies?: readonly Side[]; rail?: string; lobby?: string }

/** A tall block: windows painted on its walls, and every floor and balcony built. */
function block({ walls, roofs, work: { k, at, whole } }: Town, { box, storeys, storey, colour, bay = 4, balconies = [], rail = '#8fa9b3', lobby }: Block) {
  const [u0, v0, u1, v1] = box
  const ring = rect(...box)
  const base = Math.max(...ring.map(([u, v]) => at(u, v))) + 0.3
  const top = base + storeys * storey
  const sides: Side[] = ['back', 'south', 'front', 'north']
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const bays = Math.max(1, Math.round(long / bay))
    const W = wall(a, b)
    if (balconies.includes(sides[i])) {
      k.face('painted', W, 0, long, base - 12, base, 0, colour)
      k.quad('suites', W.at(long, base), W.at(0, base), W.at(0, top), W.at(long, top), colour, [[i * 40 + bays, 0], [i * 40, 0], [i * 40, storeys], [i * 40 + bays, storeys]])
    } else walls.wall(a, b, base - 12, base, top, colour, [long / bays, storey, storeys, 3.3 + i * 2.7 + u0])
    if (lobby && sides[i] === 'front') { // a tall glass front to the street, under a canopy
      k.face('curtain', W, 1, long - 1, base - 1, base + storey * 1.25, 0.1, lobby)
      k.block('painted', W, long * 0.3, long * 0.7, base + storey * 1.25, base + storey * 1.25 + 0.35, 0, 4.2, '#d8d2c6')
      for (const s of [0.32, 0.68]) k.block('painted', W, long * s - 0.2, long * s + 0.2, base - 1, base + storey * 1.25, 3.6, 4, '#c9c2b4', 'tb')
    }
    if (!balconies.includes(sides[i])) {
      if (whole) for (let n = 2; n <= storeys; n += 1) k.block('painted', W, 0, long, base + n * storey - 0.16, base + n * storey + 0.04, 0, 0.14, colour, 'b')
      return
    }
    const deep = 1.7
    for (let n = lobby ? 2 : 1; n < storeys; n++) {
      const y = base + n * storey
      k.block('painted', W, 0.4, long - 0.4, y - 0.24, y, 0, deep, '#d9d3c6')
      k.face('steel', W, 0.45, long - 0.45, y, y + 1, deep - 0.06, rail)
      if (whole) k.face('steel', wall(b, a), 0.45, long - 0.45, y, y + 1, -deep + 0.1, rail)
    }
    // walls between the rooms throw their shade on the front
    const every = whole ? 2 : 4
    for (let n = 0; n <= bays; n += every) {
      const s = Math.min(long - 0.35, Math.max(0.35, n * long / bays))
      k.block('painted', W, s - 0.14, s + 0.14, base + storey * (lobby ? 1.3 : 0.1), top, 0, deep + 0.1, colour, 'b')
    }
    k.block('painted', W, 0, long, top - 0.3, top + 0.1, 0, deep + 0.5, '#e0dbcf')
  })
  k.sweep('painted', ring, [[0, top - 0.3], [0.25, top - 0.1], [0.25, top + 1], [0, top + 1]], '#d9d3c6')
  k.sweep('painted', [...ring].reverse(), [[0, top], [0, top + 1]], '#b9b3a7') // the back of the parapet
  roofs.cap(ring, top + 0.05, '#9a958c')
  // what every roof here has on it: a stair head, black tanks, a row of panels
  const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2]
  k.box('painted', [mu - 4, top, mv - 3], [mu + 3, top + 3.2, mv + 3], colour)
  if (whole) for (let i = 0; i < 3; i++) k.lathe('painted', u0 + 5 + i * 2.6, v0 + 4, [[1, top], [1, top + 1.7], [0.3, top + 2.1], [0, top + 2.1]], '#1d1e20', 9)
  return { base, top, ring }
}

/** The hotel across the street: nine floors of balconies, a terrace on its roof, palms before it, and a pool at its south side. */
function hotel(town: Town) {
  const { work } = town
  const { k, at, whole } = work
  k.group = 'own hotel'
  const { top } = block(town, { box: HOTEL, storeys: 9, storey: 3.5, colour: '#d6cdbb', balconies: ['front', 'south'], lobby: '#6f8c96' })
  const [u0, , u1, v1] = HOTEL
  // the bar on the roof, under a thin white shade
  k.box('curtain', [u1 - 27, top + 0.1, v1 - 14], [u1 - 6, top + 3, v1 - 4], '#7d98a0')
  k.box('painted', [u1 - 30, top + 3.1, v1 - 17], [u1 - 3, top + 3.45, v1 + 0.5], '#e4dfd3', '')
  for (const u of [u1 - 29, u1 - 4]) for (const v of [v1 - 16, v1 - 0.4]) k.box('painted', [u - 0.15, top, v - 0.15], [u + 0.15, top + 3.1, v + 0.15], '#cfc9bd')
  if (whole) for (let u = u0 + 3; u < u1 - 31; u += 2.4) k.box('hedge', [u, top + 0.1, v1 - 1.5], [u + 1.7, top + 1.9, v1 - 0.4], '#55793a')
  // the pool
  const [p0, p1, q0, q1] = [u1 + 6, u1 + 24, -78, -68]
  const y = at((p0 + p1) / 2, (q0 + q1) / 2) + 0.5
  k.box('paving', [p0 - 4, y - 6, q0 - 5], [p1 + 4, y, q1 + 4], '#cdbfa8')
  k.quad('pool', [p0, y + 0.03, q1], [p1, y + 0.03, q1], [p1, y + 0.03, q0], [p0, y + 0.03, q0], '#2fa5b5')
  for (let i = 0; i < 6; i++) {
    const u = p0 + 1.5 + i * 3
    k.lathe('canvas', u, q1 + 2.2, [[1.45, y + 2.2], [0, y + 2.9]], i % 2 ? '#e4dccb' : '#c98a2c', 8)
    k.lathe('iron', u, q1 + 2.2, [[0.04, y], [0.04, y + 2.3]], '#4a4038', 4)
  }
}

function second(town: Town) {
  const { k } = town.work
  k.group = 'own second hotel'
  const { top } = block(town, { box: SECOND, storeys: 9, storey: 3.5, colour: '#c9c0b2', balconies: ['front'], rail: '#73909a', lobby: '#64808a' })
  const [u0, v0, u1, v1] = SECOND
  k.box('curtain', [u0 + 3, top + 0.1, v0 + 3], [u1 - 3, top + 3.4, v1 - 3], '#6d8b95')
  k.box('painted', [u0 + 1.5, top + 3.4, v0 + 1.5], [u1 - 1.5, top + 3.8, v1 - 1.5], '#ded8cc', '')
}

/** Flats: painted plaster in two colours, with washing and plants on the balconies. */
function flats(town: Town) {
  const { k } = town.work
  k.group = 'own flats'
  block(town, { box: FLATS, storeys: 9, storey: 3.1, colour: '#d2b48f', bay: 3.6, balconies: ['front', 'south'], rail: '#a85f45' })
}

/** The cluster of towers in the centre, half a kilometre off: glass, floors and piers, each of its own make. */
function towers(town: Town) {
  const { walls, roofs, work: { k, at, whole } } = town
  for (const { box, high, colour, glass, style } of TOWERS) {
    k.group = 'own towers'
    const ring = rect(...box)
    const base = Math.min(...ring.map(([u, v]) => at(u, v)))
    const top = base + high
    const storey = 3.7
    const floors = Math.floor(high / storey)
    if (style === 'glass') {
      ring.forEach((a, i) => k.face('curtain', wall(a, ring[(i + 1) % 4]), 0, Math.hypot(ring[(i + 1) % 4][0] - a[0], ring[(i + 1) % 4][1] - a[1]), base - 8, top, 0, glass))
      for (const [u, v] of ring) k.box('painted', [u - 1.2, base - 8, v - 1.2], [u + 1.2, top + 3, v + 1.2], colour)
      for (let n = 1; n <= floors; n += whole ? 1 : 3) k.sweep('painted', ring, [[0, base + n * storey - 0.3], [0.35, base + n * storey - 0.3], [0.35, base + n * storey + 0.2], [0, base + n * storey + 0.2]], colour)
    } else {
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % 4]
        const long = Math.hypot(b[0] - a[0], b[1] - a[1])
        walls.wall(a, b, base - 8, base, top, colour, [long / Math.round(long / 3), high / floors, floors, 7 + i * 1.7 + box[0]])
        if (style === 'fins') for (let s = 1.5; s < long; s += whole ? 3 : 6) k.block('painted', wall(a, b), s - 0.25, s + 0.25, base, top + 1.5, 0, 0.9, '#cbb999', 'b')
      })
      if (style === 'bands') for (let n = 1; n <= floors; n += whole ? 1 : 2) k.sweep('painted', ring, [[0, base + n * storey - 1], [0.6, base + n * storey - 1], [0.6, base + n * storey + 0.1], [0, base + n * storey + 0.1]], '#ddd6c6')
    }
    k.sweep('painted', ring, [[0, top - 0.5], [0.5, top - 0.4], [0.5, top + 1.2], [0, top + 1.2]], colour)
    roofs.cap(ring, top + 0.6, '#8f8b84')
    const [mu, mv] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]
    k.box('painted', [mu - 6, top, mv - 5], [mu + 5, top + 5, mv + 5], colour)
    k.lathe('iron', mu - 3, mv, [[0.3, top + 5], [0.08, top + 15], [0, top + 15.2]], '#9c4534', 4)
  }
}

function tallest({ roofs, work: { k, at, whole } }: Town) {
  const { box: [u0, v0, u1, v1], high } = TALLEST
  k.group = 'own tallest'
  const ring = rect(u0, v0, u1, v1)
  const base = Math.min(...ring.map(([u, v]) => at(u, v)))
  const top = base + high
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4]
    const W = wall(a, b)
    k.face('curtain', W, 0, W.length, base - 10, top, 0, '#5a9a92')
    for (const s of [0, 0.26, 0.5, 0.74, 1]) { const x = Math.min(W.length - 1, Math.max(1, s * W.length)); k.block('painted', W, x - 0.9, x + 0.9, base - 10, top + 2, 0, 0.9, '#dfd6c0', 'b') }
    for (let n = 4; n < high; n += whole ? 4.5 : 13.5) k.block('painted', W, 0, W.length, base + n - 0.3, base + n + 0.3, 0, 0.35, '#cfc8b6')
  })
  roofs.cap(ring, top, '#8f8b84')
  // the lattice: white bars that cross, and a ring over them
  const inner = offset(ring, -3)
  inner.forEach((a, i) => {
    const b = inner[(i + 1) % 4]
    for (let n = 0; n < 5; n++) for (const flip of [false, true]) {
      const on = (t: number, y: number): Point => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
      const [s, e] = flip ? [(n + 1) / 5, n / 5] : [n / 5, (n + 1) / 5]
      const d = 0.5 / Math.hypot(b[0] - a[0], b[1] - a[1])
      for (const way of [1, -1]) k.quad('painted', on(s + d * way, top), on(s - d * way, top), on(e - d * way, top + 9), on(e + d * way, top + 9), '#e6e2d8')
    }
    k.box('painted', [Math.min(a[0], b[0]) - 0.5, top + 8.6, Math.min(a[1], b[1]) - 0.5], [Math.max(a[0], b[0]) + 0.5, top + 9.8, Math.max(a[1], b[1]) + 0.5], '#e6e2d8', '')
  })
  k.lathe('painted', (u0 + u1) / 2, (v0 + v1) / 2, [[0.9, top], [0.6, top + 12], [0.15, top + 24], [0, top + 24.2]], '#dcd8ce', 6)
}

/** Palms and shade trees in the hotel's forecourt and along the far side of the street. */
function green({ plant, whole }: Work) {
  const of = (kind: Kind, trees: [number, number, number][], ring: 0 | 1 | 2) => plant(kind, trees.map(([u, v, high]) => ({ at: [u, v], high })), ring)
  of('date', [[-50, -42, 11], [-41, -42, 12], [-32, -42, 11], [-20, -42, 12], [-11, -42, 11], [-2, -42, 12], [10, -62, 10], [31, -62, 9]].slice(0, whole ? 8 : 4) as [number, number, number][], whole ? 1 : 0)
  of('broad', [[-46, -38.6, 14], [-27, -39, 15.5], [-6, -38.8, 14.5], [13, -40, 13], [27, -46, 12], [42, -46, 13], [-62, -42, 13], [54, -60, 12], [-74, -60, 12], [-78, -84, 11], [60, -90, 12], [13, -96, 11]], whole ? 1 : 0)
}

export function neighbours(work: Work) {
  const town: Town = { walls: new Mass(true), roofs: new Mass(), work }
  hotel(town)
  second(town)
  flats(town)
  towers(town)
  tallest(town)
  green(work)
  const { to, whole } = work
  to.add(town.walls.shape()!, { name: 'own blocks walls', frame: 'building', finish: 'facade', casts: whole, receives: true })
  to.add(town.roofs.shape()!, { name: 'own blocks roofs', frame: 'building', finish: 'lead', casts: false, receives: true })
}

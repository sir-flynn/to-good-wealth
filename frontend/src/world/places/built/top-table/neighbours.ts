import { CylinderGeometry } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { fromGeometry } from '../../kit/shape'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import type { Work } from '../kind'

// The two great offices on either side, in a few thousand faces: their windows are painted on, their columns, cornices and roofs are built.

/**
 * From corner to corner, to the nearest metre or so. The colonnade of the Treasury is 466 feet long, as the Archipedia of the Society of Architectural
 * Historians has it, and an old caption gives the building a width of 266. The ground plan of the other was to counterbalance it, says its nomination to
 * the National Register. How far either stands from the house, and all the rest of them, is by eye.
 */
export const OFFICES = { west: [-229, -68, -145, 84], east: [151, -69, 233, 77] } as const
const [GRANITE, LIGHTER, SLATE] = ['#b7b3aa', '#c9c5bb', '#4d5359']
/** A wall behind columns, where the sky hardly reaches. */
const DEEP = '#6f6c67'
type Box = readonly [u0: number, v0: number, u1: number, v1: number]

interface Building { walls: Mass; roofs: Mass; columns: Stand[]; work: Work }

/** Walls with their windows, and a ledge at every storey that has one. */
function block({ walls, work: { k } }: Building, box: Box, base: number, storeys: number, storey: number, colour: string, { bay = 4, ledges = [] as number[], behind = [] as readonly number[] } = {}) {
  const ring = rect(...box)
  const top = base + storeys * storey
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    walls.wall(a, b, base - 5, base, top, behind.includes(i) ? DEEP : colour, [long / Math.max(1, Math.round(long / bay)), storey, storeys, 11 + i * 3.1 + box[0]])
  })
  for (const n of ledges) k.sweep('ashlar', ring, [[0, base + n * storey - 0.25], [0.4, base + n * storey], [0, base + n * storey + 0.2]], LIGHTER)
  k.sweep('ashlar', ring, [[0, top - 0.9], [0.3, top - 0.7], [1.1, top - 0.15], [1.1, top + 0.25], [0, top + 0.3]], LIGHTER)
  return { ring, top }
}

/** A steep roof of slates, flat on top, with round dormers along its foot where there is room for them. */
function mansard({ roofs, work: { k } }: Building, ring: Spot[], top: number, high: number, deep: number, dormers: number, courts: readonly Spot[][] = []) {
  const inner = offset(ring, -deep)
  ring.forEach(([u, v], i) => {
    const j = (i + 1) % ring.length
    k.quad('slate', [ring[j][0], top, ring[j][1]], [u, top, v], [inner[i][0], top + high, inner[i][1]], [inner[j][0], top + high, inner[j][1]], SLATE)
    if (!dormers) return
    const long = Math.hypot(ring[j][0] - u, ring[j][1] - v)
    const n = Math.round(long / dormers)
    const [p, q] = [(ring[j][0] - u) / long, (ring[j][1] - v) / long]
    for (let m = 0; m < n; m++) {
      const s = (m + 0.5) * long / n
      const at = (along: number, y: number, out: number): Point => [u + p * (s + along) + q * out, top + y, v + q * (s + along) - p * out]
      const [w, h] = [0.85, Math.min(3, high * 0.55)]
      k.quad('ashlar', at(w, 0.3, -0.3), at(-w, 0.3, -0.3), at(-w, h, -0.3), at(w, h, -0.3), LIGHTER)
      k.quad('lead', at(w * 0.6, 0.7, -0.27), at(-w * 0.6, 0.7, -0.27), at(-w * 0.6, h - 0.4, -0.27), at(w * 0.6, h - 0.4, -0.27), '#2b2f36')
      k.tri('ashlar', at(w * 1.2, h, -0.25), at(-w * 1.2, h, -0.25), at(0, h + 0.8, -0.25), LIGHTER)
      k.quad('lead', at(0, h + 0.8, -0.25), at(-w * 1.2, h, -0.25), at(-w * 1.2, h, -deep), at(0, h + 0.8, -deep), SLATE)
      k.quad('lead', at(w * 1.2, h, -0.25), at(0, h + 0.8, -0.25), at(0, h + 0.8, -deep), at(w * 1.2, h, -deep), SLATE)
    }
  })
  k.sweep('ashlar', inner, [[0, top + high], [0.25, top + high + 0.1], [0.25, top + high + 0.4], [0, top + high + 0.45]], LIGHTER)
  roofs.cap(inner, top + high + 0.1, '#5d6268', courts)
}

/** Columns in a row, each a storey or more high. */
function row({ columns }: Building, [u0, v0]: Spot, [u1, v1]: Spot, n: number, foot: number, high: number, radius: number) {
  for (let i = 0; i < n; i++) columns.push({ at: [u0 + (u1 - u0) * (i + 0.5) / n, foot, v0 + (v1 - v0) * (i + 0.5) / n], size: [radius, high, radius] })
}

/** Columns on every storey of one front from the second up, each row with the beam it carries, between two piers of stone. The front runs as an outline does. */
function tiers(to: Building, a: Spot, b: Spot, base: number, storey: number, floors: number, n: number) {
  const { k } = to.work
  const W = wall(a, b)
  const top = base + (floors + 1) * storey
  for (const [s0, s1] of [[0, 1.5], [W.length - 1.5, W.length]]) k.block('ashlar', W, s0, s1, base - 4, top, -0.2, 1.5, GRANITE)
  k.block('ashlar', W, 1.5, W.length - 1.5, base - 4, base + storey, 0, 1.5, GRANITE) // what they stand on, with its windows
  for (let floor = 1; floor <= floors; floor++) {
    const foot = base + floor * storey
    k.block('ashlar', W, 0, W.length, foot + storey - 0.75, foot + storey + 0.06, 0, 1.62, LIGHTER, '')
    row(to, W.spot(1.5, 0.95), W.spot(W.length - 1.5, 0.95), n, foot + 0.06, storey - 0.8, 0.46)
  }
}

/** The Eisenhower building: grey granite, storey on storey of columns, steep slate roofs and a crowd of chimneys. */
function west(to: Building, full: boolean) {
  const { k, at } = to.work
  const [u0, v0, u1, v1] = OFFICES.west
  const [base, storey] = [at(-186, 90) + 0.5, 4.7]
  const middle = (v0 + v1) / 2
  const body = block(to, [u0 + 3, v0 + 3, u1 - 3, v1 - 3], base, 5, storey, GRANITE, { ledges: [1, 2, 3, 4] })
  // two great courts within, open to the sky, with windows all round
  const courts = [[-44, -7], [24, 61]].map(([a, b]) => rect(u0 + 21, a, u1 - 21, b).reverse())
  for (const court of courts) court.forEach((a, i) => {
    const b = court[(i + 1) % 4]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    to.walls.wall(a, b, base - 5, base, body.top + 5.5, LIGHTER, [long / Math.round(long / 4), storey, 6, 5 + i])
  })
  mansard(to, body.ring, body.top, 5.4, 2.6, full ? 6 : 0, courts)
  // a tall pavilion in the middle of every side, and lower ones at the corners
  const tall: Box[] = [[u0 + 27, v1 - 12, u1 - 27, v1], [u0 + 27, v0, u1 - 27, v0 + 12], [u1 - 12, middle - 17, u1, middle + 17], [u0, middle - 17, u0 + 12, middle + 17]]
  const corners: Box[] = [[u0, v1 - 16, u0 + 15, v1], [u1 - 15, v1 - 16, u1, v1], [u1 - 15, v0, u1, v0 + 16], [u0, v0, u0 + 15, v0 + 16]]
  // the fronts that anybody sees: the south, the east towards the house, and the north on the avenue. By the corners of `rect`: 0 north, 1 east, 2 south
  const fronts = (box: Box, sides: readonly number[], floors: number, n: number) => {
    const ring = rect(...box)
    for (const i of sides) tiers(to, ring[i], ring[(i + 1) % 4], base, storey, floors, n)
  }
  const seen = [[2], [0], [1], []]
  const ends = [[2], [1, 2], [0, 1], [0]]
  tall.forEach((box, i) => fronts(box, seen[i], 4, full ? 8 : 6))
  corners.forEach((box, i) => fronts(box, ends[i], 3, full ? 4 : 3))
  for (const [i, box] of tall.entries()) {
    const { ring, top } = block(to, box, base, 6, storey, GRANITE, { ledges: [1, 2, 3, 4, 5], behind: seen[i] })
    mansard(to, ring, top, 8.5, 3, full ? 5.5 : 0)
  }
  for (const [i, box] of corners.entries()) {
    const { ring, top } = block(to, box, base, 5, storey, GRANITE, { ledges: [1, 2, 3, 4], behind: ends[i] })
    mansard(to, ring, top, 8, 2.8, full ? 5 : 0)
  }
  if (full) for (let floor = 1; floor < 5; floor++) {
    const foot = base + floor * storey + 0.2
    const high = storey - 0.5
    row(to, [u1 - 2.2, v0 + 17], [u1 - 2.2, middle - 18], 9, foot, high, 0.42)
    row(to, [u1 - 2.2, middle + 18], [u1 - 2.2, v1 - 17], 9, foot, high, 0.42)
  }
  const roof = body.top + 5
  const spots: Spot[] = [[u0 + 9, v0 + 24], [u0 + 9, middle - 26], [u0 + 9, middle + 26], [u0 + 9, v1 - 24], [u1 - 9, v0 + 24], [u1 - 9, middle - 26], [u1 - 9, middle + 26], [u1 - 9, v1 - 24], [u0 + 21, v1 - 9], [u1 - 21, v1 - 9], [u0 + 21, v0 + 9], [u1 - 21, v0 + 9]]
  for (const [u, v] of spots) {
    k.box('ashlar', [u - 1, roof - 3, v - 2.2], [u + 1, roof + 5.4, v + 2.2], '#a79f92')
    k.box('ashlar', [u - 1.25, roof + 4.5, v - 2.45], [u + 1.25, roof + 5, v + 2.45], LIGHTER, '')
  }
}

/** The Treasury: pale granite, one long row of columns along each side, and a low roof behind a balustrade. */
function east(to: Building, full: boolean) {
  const { k, at } = to.work
  const [u0, v0, u1, v1] = OFFICES.east
  const [base, storey, colour] = [at(192, 88) + 0.4, 4.5, '#cdc8bb']
  const { ring, top } = block(to, [u0 + 4, v0 + 4, u1 - 4, v1 - 4], base, 4, storey, colour, { ledges: [1], behind: [0, 2, 3] })
  k.cap('seamed', ring, top + 0.25, '#8d9092')
  const inner = offset(ring, -5)
  inner.forEach((_, i) => {
    const [[a, b], [c, d], [e, f], [g, h]] = [ring[(i + 1) % 4], ring[i], inner[i], inner[(i + 1) % 4]]
    k.quad('seamed', [a, top + 0.3, b], [c, top + 0.3, d], [e, top + 2.4, f], [g, top + 2.4, h], '#8d9092')
  })
  k.cap('seamed', inner, top + 2.4, '#7f8385')
  // a porch under a gable to the south, the west and the east, and the columns between
  const foot = base + storey + 0.1
  const high = storey * 3 - 1.3
  const middle = (u0 + u1) / 2
  const porch = (a: Spot, b: Spot, back: Spot, n: number) => {
    const box: Box = [Math.min(a[0], b[0], back[0]), Math.min(a[1], b[1], back[1]), Math.max(a[0], b[0], back[0]), Math.max(a[1], b[1], back[1])]
    k.box('ashlar', [box[0], base - 4, box[1]], [box[2], foot, box[3]], LIGHTER)
    k.box('ashlar', [box[0], foot + high, box[1]], [box[2], top + 0.3, box[3]], LIGHTER, '')
    const along = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1])
    const inset = (p: Spot): Spot => [p[0] + Math.sign(back[0] - p[0]) * (along ? 0 : 1.1), p[1] + Math.sign(back[1] - p[1]) * (along ? 1.1 : 0)]
    row(to, inset(a), inset(b), n, foot, high, 0.72)
    const peak: Point = [(a[0] + b[0]) / 2, top + 0.3 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.13, (a[1] + b[1]) / 2]
    k.tri('ashlar', [b[0], top + 0.3, b[1]], [a[0], top + 0.3, a[1]], peak, LIGHTER)
    const [du, dv] = along ? [0, back[1] - a[1]] : [back[0] - a[0], 0]
    const behind: Point = [peak[0] + du * 1.6, peak[1], peak[2] + dv * 1.6]
    k.quad('seamed', peak, [a[0], top + 0.3, a[1]], [a[0] + du * 1.6, top + 0.3, a[1] + dv * 1.6], behind, '#8d9092')
    k.quad('seamed', [b[0], top + 0.3, b[1]], peak, behind, [b[0] + du * 1.6, top + 0.3, b[1] + dv * 1.6], '#8d9092')
  }
  porch([middle + 15, v1], [middle - 15, v1], [middle, v1 - 5], 8)
  porch([u0, 20], [u0, -10], [u0 + 5, 5], 8)
  // and the long colonnades: a plinth, a row of columns as high as three storeys with the wall in their shade, and the beam over all of them
  const colonnade = (a: Spot, b: Spot, every: number) => {
    const W = wall(a, b)
    k.block('ashlar', W, 0, W.length, base - 4, foot, 0, 2.7, LIGHTER)
    k.block('ashlar', W, 0, W.length, foot + high, top + 0.3, 0, 2.7, LIGHTER, '')
    row(to, W.spot(0, 1.7), W.spot(W.length, 1.7), Math.round(W.length / every), foot, high, 0.62)
  }
  const every = full ? 4.1 : 5.4
  const [n0, n1, n2, n3] = rect(u0 + 4, v0 + 4, u1 - 4, v1 - 4)
  colonnade([n3[0], n3[1] - 6], [n3[0], 21], every)
  colonnade([n3[0], -11], [n0[0], n0[1] + 6], every)
  colonnade([n2[0] - 6, n2[1]], [middle + 16, n2[1]], every)
  colonnade([middle - 16, n2[1]], [n3[0] + 6, n2[1]], every)
  if (full) colonnade([n0[0] + 6, n0[1]], [n1[0] - 6, n1[1]], every)
}

export function neighbours(work: Work) {
  const { k, to, whole } = work
  const both: Building = { walls: new Mass(true), roofs: new Mass(), columns: [], work }
  k.group = 'own west office'
  west(both, whole)
  k.group = 'own east office'
  east(both, whole)
  to.add(both.walls.shape()!, { name: 'own offices walls', frame: 'building', finish: 'facade', casts: whole, receives: true })
  to.add(both.roofs.shape()!, { name: 'own offices roofs', frame: 'building', finish: 'lead', casts: whole, receives: true })
  const pillar = () => fromGeometry(new CylinderGeometry(0.85, 1, 1, whole ? 8 : 5, 1, true).translate(0, 0.5, 0), ['position', 'normal'])
  to.crowd(to.shape('pillar', pillar), both.columns, { name: 'own offices columns', frame: 'building', finish: 'pillar', casts: false, receives: true })
}

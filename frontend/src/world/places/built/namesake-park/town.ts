import type { Point, Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { Mass } from '../../plain/Mass'
import type { Work } from '../kind'
import { seen } from './measures'
import { placed } from './parts'

// The houses that are seen over the park's edge, at their true height and breadth. Their windows are painted on; ledges, bays, roofs and chimneys are built.

interface Town { walls: Mass; slates: Mass; flats: Mass; work: Work }
interface Block { wide: number; deep: number; storeys: number; storey?: number; colour: string; bay?: number; roof?: 'flat' | 'hip'; tone?: string; ledges?: readonly number[]; ledge?: string; rise?: number; own?: number; base?: number }

/** The four corners of something that is turned, clockwise as seen from above. */
const corners = ([u, v]: Spot, turn: number, x0: number, z0: number, x1: number, z1: number): Spot[] => {
  const put = placed([u, v], 0, turn)
  return ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const).map(([x, z]): Spot => {
    const p = put(x, 0, z)
    return [p[0], p[2]]
  })
}

/** A building on a plan, with its roof. */
function raise({ walls, slates, flats, work: { k, at, whole } }: Town, ring: Spot[], { storeys, storey = 3.3, colour, bay = 3.2, roof = 'flat', tone = '#5a5f66', ledges = [], ledge = '#b9a888', rise = 3.4, own = 3, base }: Omit<Block, 'wide' | 'deep'>) {
  const y = base ?? Math.min(...ring.map(([u, v]) => at(u, v)))
  const top = y + storeys * storey + 0.5
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    walls.wall(a, b, y - 4, y, top, colour, [long / Math.max(1, Math.round(long / bay)), storey, storeys, own + i * 2.3])
  })
  for (const n of whole ? ledges : []) k.sweep('ashlar', ring, [[0, y + n * storey - 0.2], [0.25, y + n * storey], [0, y + n * storey + 0.15]], ledge)
  if (roof === 'flat') {
    k.sweep('ashlar', ring, [[0, top - 0.5], [0.18, top - 0.45], [0.18, top + 0.5], [-0.3, top + 0.5], [-0.3, top]], ledge)
    flats.cap(offset(ring, -0.28), top + 0.02, tone)
    return top
  }
  const eaves = offset(ring, 0.4)
  const inner = offset(ring, -Math.min(...ring.map((a, i) => Math.hypot(ring[(i + 1) % ring.length][0] - a[0], ring[(i + 1) % ring.length][1] - a[1]))) * 0.46)
  k.sweep('ashlar', ring, [[0, top - 0.45], [0.4, top - 0.12], [0.4, top + 0.05]], ledge)
  eaves.forEach((a, i) => {
    const j = (i + 1) % eaves.length
    const up = ([u, v]: Spot, h: number): Point => [u, h, v]
    slates.face([up(eaves[j], top), up(a, top), up(inner[i], top + rise), up(inner[j], top + rise)], tone)
  })
  slates.cap(inner, top + rise, tone)
  return top
}

/** Chimneys in a row along a ridge, each with its pots. */
function stacks({ work: { k, whole } }: Town, spots: readonly Spot[], turn: number, y: number, colour: string) {
  for (const spot of spots) {
    const [a, b] = [corners(spot, turn, -0.5, -1.3, 0.5, 1.3), corners(spot, turn, -0.62, -1.42, 0.62, 1.42)]
    k.sweep('brick', a, [[0, y - 3], [0, y + 1.5]], colour)
    k.sweep('ashlar', b, [[0, y + 1.5], [0, y + 1.75], [-0.3, y + 1.75]], '#a08c70')
    k.cap('ashlar', b, y + 1.75, '#6f655a')
    if (whole) for (const z of [-0.8, 0, 0.8]) {
      const [u, , v] = placed(spot, 0, turn)(0, 0, z)
      k.lathe('painted', u, v, [[0.17, y + 1.7], [0.14, y + 2.4], [0, y + 2.4]], '#b98a62', 6)
    }
  }
}

/** Glasgow bays: windows that stand out from the wall from the first floor to the eaves. */
function bays(town: Town, spot: Spot, turn: number, xs: readonly number[], z: number, storeys: number, storey: number, colour: string, base: number) {
  for (const x of xs) {
    const put = placed(spot, 0, turn)
    const ring = ([[-1.7, 0], [-1.05, 1], [1.05, 1], [1.7, 0]] as const).map(([dx, dz]): Spot => {
      const p = put(x + dx, 0, z + dz)
      return [p[0], p[2]]
    }).reverse()
    ring.slice(1).forEach((b, i) => {
      const a = ring[i]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      town.walls.wall(a, b, base, base, base + storeys * storey + 0.6, colour, [long, storey, storeys, 4 + x + i])
    })
    town.flats.face([...ring].map(([u, v]): Point => [u, base + storeys * storey + 0.6, v]).reverse(), '#5a5f66')
  }
}

/** Student rooms in the north-east: three arms of eight storeys on a spine, buff brick and grey panels. */
function residence(town: Town) {
  const spot = seen(166, 41)
  const { k, at, whole } = town.work
  const TURN = 0.05
  const y = at(...spot)
  const about = { storeys: 8, storey: 3.05, bay: 2.9, base: y }
  const [BUFF, GREY] = ['#b0966f', '#8b8f93']
  raise(town, corners(spot, TURN, 9, -36, 20, 36), { ...about, colour: GREY, tone: '#83817c', ledge: '#6c7075', own: 12 })
  for (const [i, z] of [-30, 0, 29].entries()) {
    raise(town, corners(spot, TURN, -20, z - 6.6, 9.2, z + 6.6), { ...about, colour: BUFF, tone: '#83817c', ledge: '#7b7466', own: 20 + i, ledges: [1] })
    // panels of grey from top to bottom between the windows
    const face = placed(spot, y, TURN)
    for (const x of [-16.6, -7.9, 0.8]) k.quad('concrete', face(x - 0.8, 3.2, z + 6.66), face(x + 0.8, 3.2, z + 6.66), face(x + 0.8, 24.6, z + 6.66), face(x - 0.8, 24.6, z + 6.66), '#8e9396')
    for (const d of [-4.4, 4.4]) k.quad('concrete', face(-20.06, 3.2, z + d - 0.7), face(-20.06, 3.2, z + d + 0.7), face(-20.06, 24.6, z + d + 0.7), face(-20.06, 24.6, z + d - 0.7), '#8e9396')
    // a stair of glass at the end of each arm, and plant on the roof
    const put = placed(spot, y, TURN)
    const top = 8 * 3.05 + 1.4
    const [x, a, b] = [-20.06, z - 1.5, z + 1.5]
    k.quad('panes', put(x, 3, a), put(x, 3, b), put(x, top - 2, b), put(x, top - 2, a), '#d9a768')
    if (whole) raise(town, corners(spot, TURN, -8, z - 2.6, 1, z + 2.6), { storeys: 0, storey: 1, colour: '#7f8386', base: y + 8 * 3.05 + 2.6, tone: '#7a7d80', ledge: '#6c7075' })
  }
}

/** Two great stores of the old goods yard, six storeys with small deep windows, now flats. */
function stores(town: Town) {
  const spots: [Spot, number, string, string][] = [[seen(204, 338), 0.12, '#8e4b3a', '#c2a67e'], [seen(236, 326), 0.12, '#bfa583', '#9a5a45']]
  for (const [spot, turn, colour, ledge] of spots) {
    const top = raise(town, corners(spot, turn, -27, -10, 27, 10), { storeys: 6, storey: 3.55, bay: 3.9, colour, ledge, ledges: [1, 5], roof: 'hip', rise: 4.2, tone: '#565a60', own: 31 + turn })
    const put = placed(spot, 0, turn)
    const { k } = town.work
    // a hoist over the middle bay, as such stores have
    for (const x of [-13.5, 13.5]) {
      const ring = corners(spot, turn, x - 2.2, 9.4, x + 2.2, 10.7)
      k.sweep('brick', ring, [[0, top - 21], [0, top + 2.4]], colour)
      const [a, b, c, d] = [put(x - 2.5, top + 2.4, 11), put(x + 2.5, top + 2.4, 11), put(x, top + 4.6, 11), put(x, top + 4.6, 2)]
      k.tri('brick', a, b, c, colour)
      k.quad('slate', b, put(x + 2.5, top + 2.4, 2), d, c, '#565a60')
      k.quad('slate', put(x - 2.5, top + 2.4, 2), a, c, d, '#565a60')
      for (let n = 0; n < 5; n++) k.quad('panes', put(x - 0.9, top - 19.4 + n * 3.55, 10.76), put(x + 0.9, top - 19.4 + n * 3.55, 10.76), put(x + 0.9, top - 17.1 + n * 3.55, 10.76), put(x - 0.9, top - 17.1 + n * 3.55, 10.76), n % 2 ? '#dca768' : '#6d7f8a')
    }
  }
}

/** Offices of brick and glass in the north. */
function offices(town: Town) {
  const { k, whole } = town.work
  for (const [spot, wide, deep, storeys, colour] of [[seen(206, 352), 46, 18, 6, '#9a6a52'], [seen(232, 6), 34, 18, 5, '#a8917a']] as const) {
    const TURN = 0.04
    const ring = corners(spot, TURN, -wide / 2, -deep / 2, wide / 2, deep / 2)
    const top = raise(town, ring, { storeys, storey: 3.8, bay: 4.4, colour, ledge: '#8b8d8e', tone: '#85857f', own: 42 + wide })
    const put = placed(spot, 0, TURN)
    // a front of glass between piers of brick, and a top storey that stands back
    const n = Math.round(wide / 6)
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-wide / 2 + (i + 0.16) * wide / n, -wide / 2 + (i + 0.84) * wide / n]
      const base = top - 0.5 - storeys * 3.8
      for (let f = 0; f < storeys; f++) k.quad('panes', put(x0, base + f * 3.8 + 0.7, deep / 2 + 0.05), put(x1, base + f * 3.8 + 0.7, deep / 2 + 0.05), put(x1, base + f * 3.8 + 3.3, deep / 2 + 0.05), put(x0, base + f * 3.8 + 3.3, deep / 2 + 0.05), ['#e0b070', '#71838e', '#7d8f99', '#8b9aa2', '#d8a25f'][(i * 3 + f * 5) % 5])
    }
    raise(town, corners(spot, TURN, -wide / 2 + 3, -deep / 2 + 3, wide / 2 - 3, deep / 2 - 3), { storeys: 1, storey: 3, bay: 2.4, colour: '#7d8489', ledge: '#8b8d8e', tone: '#8a8a85', base: top, own: 7 })
    if (whole) for (const x of [-8, 5]) raise(town, corners(spot, TURN, x, -3, x + 6, 3), { storeys: 0, colour: '#8b8f91', base: top + 5.4, ledge: '#7d8183', tone: '#8b8f91' })
  }
}

/** Tenements of blond stone round a green court in the west, with their bays, slates and chimneys. */
function tenements(town: Town) {
  const { at, plant } = town.work
  const TURN = -0.1
  const court: Spot = [-118, 6]
  const y = at(...court)
  const wings: [number, number, number, number, number, string][] = [
    [17, -42, 28, 40, 4, '#bda077'], [-28, -42, -17, 40, 5, '#a9684e'], [-17, -42, 17, -31, 4, '#b89a72'], [-17, 30, 17, 41, 5, '#c0a580'],
  ]
  for (const [i, [x0, z0, x1, z1, storeys, colour]] of wings.entries()) {
    const ring = corners(court, TURN, x0, z0, x1, z1)
    const top = raise(town, ring, { storeys, storey: 3.2, colour, bay: 3.1, roof: 'hip', rise: 3.6, tone: '#595e66', ledges: [1], ledge: '#cbb48d', base: y, own: 50 + i * 3 })
    const long = Math.max(x1 - x0, z1 - z0)
    const upright = z1 - z0 > x1 - x0
    const put = placed(court, 0, TURN)
    stacks(town, Array.from({ length: Math.floor(long / 13) }, (_, n): Spot => {
      const t = (n + 0.5) / Math.floor(long / 13)
      const p = upright ? put((x0 + x1) / 2, 0, z0 + (z1 - z0) * t) : put(x0 + (x1 - x0) * t, 0, (z0 + z1) / 2)
      return [p[0], p[2]]
    }), TURN + (upright ? Math.PI / 2 : 0), top + 3.4, colour)
  }
  bays(town, court, TURN + Math.PI / 2, [-36, -27, -18, -9, 0, 9, 18, 27, 36].map((z) => z), 28, 4, 3.2, '#c6aa82', y)
  bays(town, court, TURN, [-11, 0, 11], 41, 5, 3.2, '#c9ae87', y)
  plant('broad', [[-118, -12], [-112, 12], [-123, 20]].map(([u, v]) => ({ at: [u, v] as const, high: 9 })), 1)
}

/** Three tower blocks, pale, with an edge of colour. */
function towers({ walls, flats, work: { k, at } }: Town) {
  for (const [metres, compass, high, edge, turn] of [[318, 18.6, 43, '#8d6a5d', 0.3], [342, 35.5, 40, '#5f7f86', 0.3], [356, 47, 37, '#8f8455', 0.34]] as const) {
    const spot = seen(metres, compass)
    const y = at(...spot)
    const storeys = Math.round(high / 2.75)
    const ring = corners(spot, turn, -10.5, -7.5, 10.5, 7.5)
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 4]
      walls.wall(a, b, y - 5, y, y + high, i % 2 ? '#8f8c86' : '#9a968e', [i % 2 ? 5 : 3.5, 2.75, storeys, metres / 7 + i])
    })
    flats.cap(ring, y + high, '#83827d')
    for (const [x0, z0, x1, z1] of [[-10.9, 6.2, -9.1, 7.9], [9.1, 6.2, 10.9, 7.9], [-1.1, 7.2, 1.1, 7.9], [9.1, -7.9, 10.9, -6.2]]) k.sweep('painted', corners(spot, turn, x0, z0, x1, z1), [[0, y - 2], [0, y + high + 0.6]], edge)
    k.sweep('painted', corners(spot, turn, -4, -3.4, 4, 3.4), [[0, y + high], [0, y + high + 3.2]], '#98968f')
    flats.cap(corners(spot, turn, -4, -3.4, 4, 3.4), y + high + 3.2, '#83827d')
  }
}

export function town(work: Work) {
  const { k, to } = work
  const all: Town = { walls: new Mass(true), slates: new Mass(), flats: new Mass(), work }
  k.group = 'own neighbours'
  residence(all)
  stores(all)
  offices(all)
  tenements(all)
  k.group = 'own tower blocks'
  towers(all)
  for (const [mass, name, finish] of [[all.walls, 'walls', 'facade'], [all.slates, 'slates', 'slate'], [all.flats, 'roofs', 'lead']] as const) to.add(mass.shape()!, { name: `own neighbours ${name}`, frame: 'building', finish, casts: false, receives: true }) // or the tenements would lie across the whole lawn at this hour
}
/** What the map has where they stand. */
export const BUILT: readonly { at: Spot; within: number }[] = [
  { at: seen(166, 41), within: 46 }, { at: seen(204, 338), within: 34 }, { at: seen(236, 326), within: 34 }, { at: seen(206, 352), within: 32 }, { at: seen(232, 6), within: 28 },
  { at: [-118, 6], within: 56 }, { at: seen(318, 18.6), within: 20 }, { at: seen(342, 35.5), within: 20 }, { at: seen(356, 47), within: 20 },
]

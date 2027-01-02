import type { Faces, Point, Spot } from '../../kit/building/Faces'
import { arc, type Kit } from '../../kit/building/Kit'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import { rect } from '../curves'
import { BRIDGE, HALF, IRON, LAMPS, MARKET, PAVILION, STREET } from './measures'
import { SAND } from './parts'
import { LAID, type Site } from './rise'

const [FLAG, KERB, TAR, SETT] = ['#8c8a84', '#a09d95', '#55565a', '#4f5054']
/** How high the pavements stand over the carriageway. */
export const UP = 0.14
/** The trams come along the street from the west and turn north before the hotel. */
const TURNING = { at: -104, radius: 26, north: -98 }
const TRACKS = [-44.4, -40.8]
const GAUGE = 1.435

/** A flat piece of ground, its pattern laid as the map runs. */
const lay = (k: Kit, finish: string, [u0, v0, u1, v1]: readonly [number, number, number, number], y: number, colour: string) => k.cap(finish, rect(u0, v0, u1, v1), y, colour)

/** A pavement with its kerb: `edges` are the sides that have one. */
function pavement(k: Kit, box: readonly [number, number, number, number], edges: string) {
  const [u0, v0, u1, v1] = box
  lay(k, 'flags', box, UP, FLAG)
  const W = 0.32
  const stone = (a: number, b: number, c: number, d: number) => k.box('slabs', [a, -0.2, b], [c, UP + 0.012, d], KERB)
  if (edges.includes('n')) stone(u0, v0 - 0.02, u1, v0 + W)
  if (edges.includes('s')) stone(u0, v1 - W, u1, v1 + 0.02)
  if (edges.includes('w')) stone(u0 - 0.02, v0, u0 + W, v1)
  if (edges.includes('e')) stone(u1 - W, v0, u1 + 0.02, v1)
}

/** A strip between two lines that run side by side. */
function strip(k: Kit, finish: string, left: readonly Spot[], right: readonly Spot[], y: number, colour: string) {
  for (let i = 0; i + 1 < left.length; i++) {
    const at = ([u, v]: Spot): Point => [u, y, v]
    k.quad(finish, at(right[i]), at(right[i + 1]), at(left[i + 1]), at(left[i]), colour)
  }
}

/** The way a track's middle goes: along the street, round a curve, and away to the north. */
function track(v: number, out = 0): Spot[] {
  const { at, radius, north } = TURNING
  const u = at + (v - TRACKS[0]) // the southern track is the outer one of the curve
  const r = radius + (v - TRACKS[0])
  const bend = arc([u - r, v - r], r + out, 0, Math.PI / 2, 14)
  return [[STREET.from, v + out], ...bend, [u + out, north]]
}

function lines(k: Kit) {
  const white = '#b9b7ae'
  const dash = (u0: number, v0: number, u1: number, v1: number, colour = white) => lay(k, 'painted', [u0, v0, u1, v1], 0.03, colour)
  const { west, east } = BRIDGE
  for (let u = TURNING.at + 8; u < west - 12; u += 6) dash(u, -43.1, u + 3, -42.98)
  for (let u = east + 14; u < STREET.to; u += 6) dash(u, -43.1, u + 3, -42.98)
  for (const v of [STREET.south - 0.5, STREET.south - 0.75, STREET.north + 0.5, STREET.north + 0.75]) dash(TURNING.at + 14, v - 0.05, west - 8, v + 0.05, '#a88f3c')
  for (let v = STREET.south + 8; v < BRIDGE.south; v += 6) dash(40.4, v, 40.52, v + 3)
  // a crossing before the market, its stop lines and the broken lines beside it, and a lane for the buses
  for (const u of [-71, -66.4]) for (let v = STREET.north + 0.5; v < STREET.south - 0.4; v += 0.8) dash(u, v, u + 0.16, v + 0.36)
  dash(-73, -43, -72.6, STREET.north + 0.9)
  dash(-64.9, STREET.south - 0.9, -64.5, -43)
  for (const from of [-89, -62.4]) for (let i = 0; i < 8; i++) for (const v of [STREET.south - 1.6, STREET.north + 1.6]) dash(from + i * 2, v + (i % 2 ? 0.28 : -0.28) - 0.06, from + i * 2 + 1.7, v + (i % 2 ? 0.28 : -0.28) + 0.06)
  for (let u = -40; u < west - 14; u += 4) dash(u, STREET.south - 3.72, u + 3, STREET.south - 3.5)
  // patches where the road has been opened, and iron covers
  for (const [u, v, w, d] of [[-98, -39.8, 9, 1.6], [-84, -47.4, 5, 2.2], [-58, -37.9, 14, 1.2], [-30, -45.6, 7, 1.8], [6, -38.9, 10, 1.4]]) lay(k, 'tarmac', [u, v, u + w, v + d], 0.012, '#47484c')
  for (const [u, v] of [[-88.6, -38.4], [-76, -45], [-52, -40.2], [-33, -38], [-96, -45.4]]) lay(k, 'setts', [u, v, u + 0.7, v + 0.7], 0.02, '#3b3a3a')
  // crossings at the corner of the bridge, and where the trams turn
  for (const u of [west - 8.4, west - 4.9]) dash(u, STREET.north + 0.3, u + 0.18, STREET.south - 0.3)
  for (const v of [STREET.south + 2.2, STREET.south + 5.7]) dash(west + 3.7, v, east - 3.7, v + 0.18)
}

/** A globe on a black post 8 high, with a foot of iron and a ladder's arm. */
const post = (k: Faces, fine: boolean) => {
  k.lathe('iron', 0, 0, fine ? [[0.24, 0], [0.24, 0.5], [0.17, 0.62], [0.2, 0.95], [0.1, 1.15], [0.075, 4.5], [0.06, 7.55], [0.16, 7.7], [0.1, 7.8]] : [[0.22, 0], [0.1, 1.1], [0.06, 7.7]], '#17181a', fine ? 8 : 5)
  if (fine) k.box('iron', [-0.4, 6.9, -0.025], [0.4, 6.95, 0.025], '#17181a', '')
}

/** A black post with three arms, each with a globe, as they stand on the bridge. */
const branched = (k: Faces, fine: boolean) => {
  k.lathe('iron', 0, 0, fine ? [[0.3, 0], [0.3, 0.3], [0.16, 0.5], [0.2, 0.9], [0.09, 1.1], [0.07, 4.6]] : [[0.25, 0], [0.08, 4.6]], '#1b2226', fine ? 8 : 5)
  if (fine) for (const way of [-1, 1]) for (let i = 0; i < 4; i++) {
    const at = (n: number): readonly [number, number] => [way * Math.sin(n / 4 * 1.571) * 0.85, 3.5 + (1 - Math.cos(n / 4 * 1.571)) * 0.45]
    const [[p0, y0], [p1, y1]] = [at(i), at(i + 1)]
    k.quad('iron', [0.035, y0, p0], [-0.035, y0, p0], [-0.035, y1, p1], [0.035, y1, p1], '#1b2226')
    k.quad('iron', [0, y0 - 0.05, p0], [0, y0 + 0.05, p0], [0, y1 + 0.05, p1], [0, y1 - 0.05, p1], '#1b2226')
  }
}

/** The light of the lamps on the paving, which lies over the ground that the kit would light. */
function gleams({ to, base }: Site, posts: readonly Spot[]) {
  const [position, across]: number[][] = [[], []]
  const REACH = 7.5
  for (const [u, v] of posts) for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) {
    position.push(u + a * REACH, base + UP + 0.03, v + b * REACH)
    across.push(a, b)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'own gleams', frame: 'building', finish: 'lampLight' })
}

/** Princes Street with its kerbs, its flagstones and its trams, and the way over the bridge. */
export function street(site: Site) {
  const { k, many, lamp, detail, whole, plant, base } = site
  const fine = detail.mouldings
  const { from, to, south, north, shops } = STREET
  const { west, east } = BRIDGE
  k.group = LAID
  lay(k, 'tarmac', [from, north, to, south], 0, TAR)
  lay(k, 'tarmac', [TURNING.at - 8, TURNING.north, TURNING.at + 9, north], 0, TAR)
  const [a, b, c, d]: Point[] = [[west + 3.3, 0, BRIDGE.south], [east - 3.3, 0, BRIDGE.south], [east - 3.3, 0, south], [west + 3.3, 0, south]]
  const long = BRIDGE.south - south
  k.quad('tarmac', a, b, c, d, TAR, [[0, 0.3], [0, 13.7], [long, 13.7], [long, 0.3]])
  pavement(k, [from, south, MARKET.east, MARKET.north], 'n')
  pavement(k, [MARKET.east, south, west, -HALF + 1], 'n')
  pavement(k, [HALF - 1, south, west + 3.3, BRIDGE.south], 'ne')
  pavement(k, [east - 3.3, south, to, -27], 'nw')
  pavement(k, [east - 3.3, -27, 55, BRIDGE.south], 'w')
  pavement(k, [from, shops, TURNING.at - 8, north], 'se')
  pavement(k, [TURNING.at + 9, shops, to, north], 'sw')
  // the trams' way, in dark setts, and its rails
  strip(k, 'setts', track(TRACKS[0], -2), track(TRACKS[1], 1.9), 0.015, SETT)
  for (const v of TRACKS) for (const side of [-1, 1]) for (const [d, colour, y] of [[0.09, '#2c2d30', 0.022], [0.045, '#8d9196', 0.03]] as const) strip(k, 'steel', track(v, side * GAUGE / 2 - d), track(v, side * GAUGE / 2 + d), y, colour)
  lines(k)

  const posts: Spot[] = [...LAMPS, ...[-176, -148, -120].flatMap((u): Spot[] => [[u, south + 0.8], [u, north - 0.8]]), ...[126, 160, 194, 228, 262].flatMap((u): Spot[] => [[u, south + 0.8], [u, north - 0.8]])]
  if (!detail.shadows) posts.splice(LAMPS.length)
  many('lamp post', (f) => post(f, fine), posts.map(([u, v]) => ({ at: [u, UP, v] })))
  for (const [u, v] of posts) lamp(u, UP + 7.95, v)
  gleams(site, posts)
  const arms: Stand[] = []
  for (let v = -4; v < 190; v += detail.shadows ? 38 : 76) for (const u of [west + 0.1, east - 0.1]) arms.push({ at: [u, UP, v] })
  many('bridge lamp', (f) => branched(f, fine), arms)
  for (const { at: [u, y, v] } of arms) for (const [d, h] of [[0, 4.8], [-0.85, 4.15], [0.85, 4.15]].slice(0, whole ? 3 : 1)) lamp(u, y + h, v + d)

  // the basement area before the north front, and its balustrade
  k.group = 'own area'
  for (const way of [-1, 1]) {
    const [a, b] = way < 0 ? [-HALF + PAVILION + 0.3, -6] : [6, HALF - PAVILION - 0.3]
    const v = -HALF - 2.1
    k.cap('lead', rect(a, v, b, -HALF + 0.7), UP + 0.02, '#1d1d20')
    k.parapet([[a, -HALF], [a, v], [b, v], [b, -HALF]], UP, { style: 'turned', h: 1, colour: '#b0a186', finish: SAND })
  }
  // two bay trees in tubs at the door
  for (const u of [-5.3, 5.3]) k.box('gloss', [u - 0.42, UP, -31.1], [u + 0.42, UP + 0.75, -30.3], '#1f2f29')
  plant('laurel', [-5.3, 5.3].map((u) => ({ at: [u, -30.7], y: base + UP + 0.7, high: 1.9, wide: 0.6 })), 1)
  if (!whole) return
  // young leaves and blossom that the shower brought down, most of them along the kerbs
  const random = chance(501)
  const fallen = Array.from({ length: 420 }, (): Stand => {
    const near = random() < 0.6
    return { at: [-104 + random() * 74, UP + 0.02, near ? south + 0.4 + random() ** 2 * 1.6 : south + 0.4 + random() * 5], turn: random() * 6.3, size: 0.6 + random() * 0.8 }
  })
  for (const [i, colour] of ['#8f8a3c', '#b98a92', '#6f5a2c'].entries()) many(`fallen ${colour}`, (f) => f.quad('petal', [-0.05, 0, 0.03], [0.04, 0.012, 0.045], [0.06, 0, -0.03], [-0.03, 0.01, -0.045], colour), fallen.filter((_, n) => n % 3 === i), { casts: false, spare: 'detail' })
  // thin wires on slim poles over the tracks
  k.group = 'own tram wires'
  const wire = (a: Point, b: Point) => {
    const T = 0.022
    k.quad('iron', [a[0], a[1] - T, a[2]], [b[0], b[1] - T, b[2]], [b[0], b[1] + T, b[2]], [a[0], a[1] + T, a[2]], IRON)
  }
  for (const v of TRACKS) track(v).forEach((spot, i, all) => i && wire([...at(all[i - 1])], [...at(spot)]))
  for (const u of [-182, -152, -128]) {
    for (const v of [south + 0.9, north - 0.9]) k.lathe('iron', u, v, [[0.12, 0], [0.08, 7.4], [0, 7.5]], '#3c4044', 6)
    wire([u, 7.1, south + 0.9], [u, 6.3, -42.6])
    wire([u, 6.3, -42.6], [u, 7.1, north - 0.9])
  }
}
const at = ([u, v]: Spot): Point => [u, 6.2, v]

import type { Spot } from '../kit/building/Faces'
import type { Point } from '../kit/building/Faces'
import type { Collector } from '../kit/parts'
import { chance, type Random } from '../kit/random'
import { type Cell, Mass } from './Mass'
import type { Building } from './read'
import type { TownLook } from './told'

/** Houses nearer than this throw shadows and have chimneys; the rest are drawn a slice at a time, so that those behind the camera cost nothing. */
const NEAR = 230
const SLICES = 8
const FOUNDATION = 1.5
const PARAPET = 0.55
/** Metres of wall to a window, and from floor to floor. */
const BAY = { house: 3.1, flats: 3, offices: 2.8, work: 5.5, holy: 4.6, other: 3.2 } as Record<string, number>
const STOREY = { work: 5, holy: 9, offices: 3.6 } as Record<string, number>

const SMALL = 420
const pick = <T>(list: readonly T[], random: Random) => list[Math.floor(random() * list.length)]

/** Its longest side, and the box round it along that side. */
export function boxOf(outline: readonly Spot[]) {
  let long = 0
  let way: Spot = [1, 0]
  outline.forEach(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length]
    const reach = Math.hypot(u - x, v - z)
    if (reach > long) [long, way] = [reach, [(u - x) / reach, (v - z) / reach]]
  })
  const across: Spot = [-way[1], way[0]]
  const range = ([p, q]: Spot) => {
    const all = outline.map(([x, z]) => x * p + z * q)
    return [Math.min(...all), Math.max(...all)] as const
  }
  const [a, b] = [range(way), range(across)]
  return { a, b, long: a[1] - a[0], deep: b[1] - b[0], at: (p: number, y: number, q: number): Point => [p * way[0] + q * across[0], y, p * way[1] + q * across[1]] }
}
type Box = ReturnType<typeof boxOf>

interface Masses { walls: Mass; tiles: Mass; lead: Mass }

/** A roof with a ridge along the longer way: its ends upright, or sloped as well. */
export function ridged({ walls, tiles }: Pick<Masses, 'walls' | 'tiles'>, box: Box, eaves: number, ridge: number, hipped: boolean, colour: string, wall: string, over = 0.35) {
  const [[a0, a1], [b0, b1]] = [box.a, box.b]
  const along = box.long >= box.deep
  const at = (p: number, y: number, q: number) => (along ? box.at(p, y, q) : box.at(q, y, p))
  const [[p0, p1], [q0, q1]] = along ? [[a0, a1], [b0, b1]] : [[b0, b1], [a0, a1]]
  const middle = (q0 + q1) / 2
  const inward = hipped ? Math.min((q1 - q0) / 2, (p1 - p0) / 2.2) : -over
  const turn = (corners: Point[]) => (along ? corners : corners.reverse())
  const [E, W] = [p1 - inward, p0 + inward]
  const low = eaves - 0.12
  const [out, side] = [over, hipped ? over : over]
  tiles.face(turn([at(p0 - side, low, q1 + out), at(p1 + side, low, q1 + out), at(E, ridge, middle), at(W, ridge, middle)]), colour)
  tiles.face(turn([at(p1 + side, low, q0 - out), at(p0 - side, low, q0 - out), at(W, ridge, middle), at(E, ridge, middle)]), colour)
  if (hipped) {
    tiles.face(turn([at(p1 + side, low, q1 + out), at(p1 + side, low, q0 - out), at(E, ridge, middle)]), colour)
    tiles.face(turn([at(p0 - side, low, q0 - out), at(p0 - side, low, q1 + out), at(W, ridge, middle)]), colour)
  } else {
    walls.face(turn([at(p1, eaves, q1), at(p1, eaves, q0), at(p1, ridge - 0.1, middle)]), wall)
    walls.face(turn([at(p0, eaves, q0), at(p0, eaves, q1), at(p0, ridge - 0.1, middle)]), wall)
  }
}

/** Four slopes up to a point. */
export function pointed({ tiles }: Pick<Masses, 'tiles'>, [x, z]: Spot, half: number, y: number, top: number, colour: string) {
  const [a, b, c, d]: Point[] = [[x - half, y, z + half], [x + half, y, z + half], [x + half, y, z - half], [x - half, y, z - half]]
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) tiles.face([p, q, [x, top, z]], colour)
}

const square = ([x, z]: Spot, half: number): Spot[] => [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]]
export const around = (pts: readonly Spot[], draw: (a: Spot, b: Spot) => void) => pts.forEach((a, i) => draw(a, pts[(i + 1) % pts.length]))

/** A tower at one end of a church, with a spire on it. */
export function tower(to: Masses, box: Box, base: number, body: number, colour: string, roof: string, own: number) {
  const half = Math.min(3.4, Math.max(1.8, box.deep * 0.2))
  const [x, , z] = box.at(box.a[0] + half * 1.1, 0, (box.b[0] + box.b[1]) / 2)
  const top = base + body * 1.75
  around(square([x, z], half), (a, b) => to.walls.wall(a, b, base - FOUNDATION, base, top, colour, [half * 2, body * 0.55, 3, own]))
  pointed(to, [x, z], half * 1.12, top, top + half * 5, roof)
}

function build(to: Masses, { outline, yards, low, base, ridge, eaves, kind, roof, area }: Building, look: TownLook, near: boolean, random: Random) {
  const [wall, tile, own] = [pick(look.walls, random), pick(look.roofs, random), random() * 97 + 1]
  const box = boxOf(outline)
  const full = area / Math.max(1, box.long * box.deep)
  const pitched = !yards.length && full > 0.78 && Math.min(box.long, box.deep) < 17 && roof !== 'flat' && (roof ? /gable|hip|mansard|round|skillion/.test(roof) : area < SMALL && ridge < 16 && random() < look.pitched)
  const top = base + (pitched ? Math.min(eaves, ridge * 0.72) : ridge)
  const storey = STOREY[kind] ?? 3.1
  const storeys = Math.max(1, Math.floor((top - base + 0.4) / storey))
  const bay = BAY[kind] ?? 3.2
  const cellOf = (long: number): Cell => (long < 2.4 || top - base < 2 ? [0, 1, 0, 0] : [long / Math.max(1, Math.round(long / bay)), (top - base) / storeys, storeys, own + long])
  const walls = (pts: readonly Spot[]) => around(pts, (a, b) => to.walls.wall(a, b, Math.min(low, base) - FOUNDATION, base, top + (pitched ? 0 : PARAPET), wall, cellOf(Math.hypot(b[0] - a[0], b[1] - a[1]))))
  walls(outline)
  yards.forEach(walls)
  if (pitched) ridged(to, box, top, base + Math.max(ridge, top - base + 1.2), roof ? /hip/.test(roof) : random() < 0.35, tile, wall)
  else to.lead.cap(outline, top, '#8b8279', yards)
  if (kind === 'holy' && look.spires && area > 160) tower(to, box, base, Math.max(7, eaves), wall, tile, own)
  if (roof === 'pyramidal' && !pitched) pointed(to, [(outline.reduce((sum, [x]) => sum + x, 0)) / outline.length, outline.reduce((sum, [, z]) => sum + z, 0) / outline.length], Math.min(box.long, box.deep) * 0.42, top, top + Math.min(box.long, box.deep) * 0.8, tile)
  if (!near) return
  if (pitched && look.chimneys && area > 45) for (const share of random() < 0.5 ? [0.12, 0.88] : [0.5]) {
    const [x, , z] = box.at(box.a[0] + box.long * share, 0, (box.b[0] + box.b[1]) / 2)
    const [foot, head] = [top, base + Math.max(ridge, top - base + 1.2) + 1]
    around(square([x, z], 0.45), (a, b) => to.walls.wall(a, b, foot, foot, head, '#9a7a62'))
    to.lead.cap(square([x, z], 0.45), head, '#6b5a4e')
  }
  if (!pitched && area > 180 && full > 0.6) { // what every flat roof has on it: a stair head, or the tank
    const [x, , z] = box.at(box.a[0] + box.long * (0.3 + random() * 0.4), 0, box.b[0] + box.deep * (0.35 + random() * 0.3))
    const half = 1.4 + random() * 1.2
    around(square([x, z], half), (a, b) => to.walls.wall(a, b, top, top, top + 2.6, '#a3937f'))
    to.lead.cap(square([x, z], half), top + 2.6, '#6f6862')
  }
}

/** The houses round about: their outlines and heights from the map, in warm stone, with windows that are painted rather than built. */
export function buildTown(to: Collector, buildings: readonly Building[], look: TownLook) {
  const groups = new Map<string, Masses>()
  buildings.forEach((building) => {
    const [x, z] = building.middle
    const near = Math.hypot(x, z) < NEAR
    const key = near ? 'near' : `${Math.floor((Math.atan2(z, x) / Math.PI + 1) / 2 * SLICES) % SLICES}`
    let masses = groups.get(key)
    if (!masses) groups.set(key, masses = { walls: new Mass(true), tiles: new Mass(), lead: new Mass() })
    build(masses, building, look, near, chance(Math.round(x * 13 + z * 7919)))
  })
  for (const [key, { walls, tiles, lead }] of groups) for (const [name, finish, mass] of [['walls', 'facade', walls], ['tiles', 'slate', tiles], ['roofs', 'lead', lead]] as const) {
    const shape = mass.shape()
    if (shape) to.add(shape, { name: `town ${name} ${key}`, frame: 'map', finish, casts: key === 'near', receives: true })
  }
}

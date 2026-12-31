import { Color } from 'three'
import type { Point, Spot } from '../kit/building/Faces'
import { type Kit, offset } from '../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../kit/building/Walls'
import type { Lamp } from '../kit/lamps'
import { filled } from './Mass'
import type { Building } from './read'
import { boxOf } from './town'
import type { Told, TownLook } from './told'
import type { Standing } from './view'

/** No building is given more windows than this. A huge one has larger ones instead. */
const MOST_WINDOWS = 1100
const [BAY, STOREY, FOUNDATION] = [3.3, 3.5, 2]
/** Windows let light through, so a plain wall stands behind them to keep the sun from shining out at the other side. */
const LINING = 0.7
const TRIM = '#cbb892'
const sides = (pts: readonly Spot[]) => pts.map((a, i) => wall(a, pts[(i + 1) % pts.length])).filter(({ length }) => length > 0.3)
const roundIt = (pts: readonly Spot[]) => sides(pts).reduce((sum, { length }) => sum + length, 0)

/** Its own stone is cleaner than its neighbours', so that it is found among them by day as well. */
const paler = (colour: string) => `#${new Color(colour).lerp(new Color('#fff0d2'), 0.5).getHexString()}`

/** The wall that whoever arrives sees first, and the spot on it for the door. */
function entrance(walls: readonly Wall[], way: Spot) {
  const score = (W: Wall) => {
    const [x, z] = W.spot(W.length / 2)
    return (W.facing[0] * way[0] + W.facing[1] * way[1]) * Math.min(W.length, 14) + (x * way[0] + z * way[1]) * 0.12 - Math.abs(x * way[1] - z * way[0]) * 0.18 - (W.length < 4 ? 100 : 0)
  }
  return walls.reduce((best, W) => (score(W) > score(best) ? W : best))
}

/** A lit way in, with a step and a hood over it, and a lamp on either side. */
function doorway(k: Kit, W: Wall, base: number): Lamp[] {
  const s = W.length / 2
  const w = Math.min(1.5, W.length * 0.2)
  k.block('stone', W, s - w - 0.5, s + w + 0.5, base - 0.8, base + 0.14, 0, 1.5, TRIM)
  k.block('stone', W, s - w - 0.35, s + w + 0.35, base + 3.35, base + 3.7, 0, 1.3, TRIM)
  return [-1, 1].map((side): Lamp => {
    const [u, v] = W.spot(s + side * (w + 0.8), 0.45)
    k.lathe('iron', u, v, [[0.05, base + 2.1], [0.16, base + 2.25], [0.05, base + 2.32]], '#2a2622', 6)
    return { u, v, y: base + 2.5, round: true }
  })
}

/** The place's own building on its real outline: walls with true windows, a cornice and a roof, in warmer stone than its neighbours. */
function plainOwn(k: Kit, { outline, yards, low, base, ridge, eaves, roof, area, kind }: Building, look: TownLook, way: Spot, finish = 'stone', body = paler(look.walls[0])): Lamp[] {
  const box = boxOf(outline)
  const church = kind === 'holy'
  const pitched = !yards.length && area / Math.max(1, box.long * box.deep) > (church ? 0.5 : 0.72) && Math.min(box.long, box.deep) < 22 && roof !== 'flat' && ridge < 24
  const top = base + (pitched ? Math.max(3, Math.min(eaves, ridge * 0.66)) : ridge)
  const all = [outline, ...yards].map(sides)
  const long = [outline, ...yards].reduce((sum, pts) => sum + roundIt(pts), 0)
  const grow = Math.max(1, Math.sqrt(long / BAY * (top - base) / STOREY / MOST_WINDOWS))
  const storeys = church ? 1 : Math.max(1, Math.round((top - base - 0.7) / (STOREY * grow)))
  const storey = (top - base - 0.7) / storeys
  const front = entrance(all[0], way)
  for (const walls of all) for (const W of walls) {
    const bays = Math.floor(W.length / (BAY * grow)) || (W.length > 1.7 * grow ? 1 : 0)
    const openings: Opening[] = []
    for (let f = 0; f < storeys; f++) for (let i = 0; i < bays; i++) {
      const s = (i + 0.5) * W.length / bays
      const w = Math.min(1.35 * grow, W.length / bays * 0.52)
      const foot = base + f * storey
      if (W === front && !f && Math.abs(s - W.length / 2) < Math.min(1.5, W.length * 0.2) + w / 2 + 0.2) continue
      openings.push({ s, w, y0: foot + storey * 0.26, y1: foot + storey * (f ? 0.84 : 0.88), nx: grow > 1.3 ? 4 : 2, ny: grow > 1.3 ? 3 : 2, floor: f, head: f === 0 && k.fine })
    }
    if (W === front) openings.push({ s: W.length / 2, w: Math.min(1.5, W.length * 0.2) * 2, y0: base + 0.15, y1: base + Math.min(3.2, storey * 0.88), nx: 4, ny: 2, type: GLAZING.door, sill: false, recess: 0.35 })
    k.front(finish, W, Math.min(low, base) - FOUNDATION, top, openings, body)
    k.face('lead', W, 0, W.length, base, top, -LINING, '#3a2c22')
    if (k.fine && storeys > 1) k.block('stone', W, 0, W.length, base + storey - 0.12, base + storey + 0.16, 0, 0.12, TRIM)
  }
  const tile = look.roofs[0]
  k.cornice(outline, top, { skip: outline.length > 40 ? outline.map((_, i) => i) : [] })
  if (pitched) hip(k, box, top, base + Math.max(ridge, top - base + 2), tile)
  else {
    const least = Math.min(...all[0].map(({ length }) => length))
    if (!yards.length && least > 2.5 && outline.length < 30) { // a slated slope behind the gutter, and a flat top
      k.sweep('slate', outline, [[0.1, top + 0.15], [-Math.min(2, least * 0.4), top + 2.4]], tile)
      k.cap('lead', offset(outline, -Math.min(2, least * 0.4)), top + 2.4, '#6d6660')
    } else {
      k.parapet(outline, top + 0.1, { closed: true, style: null, piers: false, colour: TRIM, h: 1 })
      flat(k, outline, yards, top + 0.12)
    }
  }
  return doorway(k, front, base)
}

function flat(k: Kit, outline: readonly Spot[], yards: readonly Spot[][], y: number) {
  if (!yards.length) return k.cap('lead', outline, y, '#8b8279')
  for (const [a, b, c] of filled(outline, yards)) k.tri('lead', [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], '#8b8279')
}

function hip(k: Kit, box: ReturnType<typeof boxOf>, eaves: number, ridge: number, colour: string, over = 0.5) {
  const along = box.long >= box.deep
  const at = (p: number, y: number, q: number): Point => (along ? box.at(p, y, q) : box.at(q, y, p))
  const [[p0, p1], [q0, q1]] = along ? [box.a, box.b] : [box.b, box.a]
  const m = (q0 + q1) / 2
  const inward = Math.min((q1 - q0) / 2, (p1 - p0) / 2.4)
  const [A, B, C, D, E, W] = [at(p0 - over, eaves, q1 + over), at(p1 + over, eaves, q1 + over), at(p1 + over, eaves, q0 - over), at(p0 - over, eaves, q0 - over), at(p1 - inward, ridge, m), at(p0 + inward, ridge, m)]
  const face = (pts: Point[]) => {
    const [a, b, c, d] = along ? pts : [...pts].reverse()
    if (d) k.quad('slate', a, b, c, d, colour)
    else k.tri('slate', a, b, c, colour)
  }
  face([A, B, E, W])
  face([C, D, W, E])
  face([B, C, E])
  face([D, A, W])
}

/** A front cut from the rock: columns in two rows, a broken gable, and firelight in the doorway, with the cliff rough round it. */
function carved(k: Kit, { base, ridge }: Building, { way, ground }: Pick<Standing, 'way' | 'ground'>, middle: Spot): Lamp[] {
  const [ROCK, CUT, DEEP] = ['#c27852', '#dc9d76', '#2a130c']
  const [half, tall] = [14, Math.min(ridge, 36)]
  const right: Spot = [way[1], -way[0]]
  const spot = (u: number, v: number): Spot => [middle[0] + right[0] * u + way[0] * v, middle[1] + right[1] * u + way[1] * v]
  const at = (u: number, y: number, v: number): Point => {
    const [x, z] = spot(u, v)
    return [x, y, z]
  }
  const face = (u0: number, u1: number, y0: number, y1: number, v: number, colour: string) => k.quad('rock', at(u0, y0, v), at(u1, y0, v), at(u1, y1, v), at(u0, y1, v), colour)
  const block = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, colour: string) => {
    face(u0, u1, y0, y1, v1, colour)
    k.quad('rock', at(u1, y0, v1), at(u1, y0, v0), at(u1, y1, v0), at(u1, y1, v1), colour)
    k.quad('rock', at(u0, y0, v0), at(u0, y0, v1), at(u0, y1, v1), at(u0, y1, v0), colour)
    k.quad('rock', at(u0, y1, v1), at(u1, y1, v1), at(u1, y1, v0), at(u0, y1, v0), colour)
    k.quad('rock', at(u0, y0, v0), at(u1, y0, v0), at(u1, y0, v1), at(u0, y0, v1), colour)
  }
  // the cliff: sheets of rock that lean back, uneven in every direction, and open where the front is cut
  const rough = (a: number, b: number) => Math.sin(a * 1.7 + b * 0.9) * 0.5 + Math.sin(a * 0.61 - b * 1.3 + 2) * 0.8 + Math.sin(a * 3.1 + b * 2.3) * 0.25
  const [ACROSS, UP, REACH] = [44, 12, 74]
  const crest = (u: number) => (tall + 11) * Math.max(0, 1 - (Math.abs(u) / REACH) ** 2.6) + rough(u * 0.23, 1) * 2.4
  const cliff = (i: number, j: number): Point => {
    const u = (i / ACROSS * 2 - 1) * REACH
    const t = j / UP
    const cut = Math.abs(u) < half + 1.5
    const [foot, top] = [ground(...spot(u, 0)) - 5, base + crest(u)]
    const y = cut ? base + tall + 1.5 + (top - base - tall - 1.5) * t : foot + (Math.max(top, foot + 1) - foot) * t
    const v = (cut ? 1 : 3.4 - Math.abs(u) * 0.05) - t ** 1.6 * 7 + rough(u * 0.31, t * 5) * (cut ? 0.5 : 1.7)
    return at(u, y, v)
  }
  const back = (i: number, j: number): Point => {
    const u = (i / ACROSS * 2 - 1) * REACH
    const t = j / 4
    const v = -6 - t * 46
    const down = ground(...spot(u, v)) - 3
    const top = base + crest(u)
    return at(u, j ? down + (Math.max(top, down) - down) * Math.cos(t * Math.PI / 2) + rough(u * 0.2, j) * 1.6 : top, j ? v : -6 + rough(u * 0.31, 5) * (Math.abs(u) < half + 1.5 ? 0.5 : 1.7) + (Math.abs(u) < half + 1.5 ? 0 : 2.4 - Math.abs(u) * 0.05))
  }
  for (let i = 0; i < ACROSS; i++) {
    for (let j = 0; j < UP; j++) k.quad('rock', cliff(i, j), cliff(i + 1, j), cliff(i + 1, j + 1), cliff(i, j + 1), ROCK)
    for (let j = 0; j < 4; j++) k.quad('rock', back(i, j), back(i + 1, j), back(i + 1, j + 1), back(i, j + 1), ROCK)
  }
  for (const side of [-1, 1]) block(Math.min(side * half, side * (half + 4)), Math.max(side * half, side * (half + 4)), -5, 1.4, base - 5, base + tall + 3, ROCK)
  block(-half - 4, half + 4, -5, 0.9, base + tall, base + tall + 3, ROCK)

  const mid = base + tall * 0.54
  face(-half, half, base - 2, base + tall, -3, CUT)
  block(-half, half, -3, 1.6, base - 3, base + 1, CUT)
  for (const [u, w, h] of [[0, 2.3, 11], [-9.5, 0.9, 5.4], [9.5, 0.9, 5.4]]) {
    block(u - w - 0.5, u + w + 0.5, -3, -2.6, base + 1, base + h + 0.6, '#c98a64')
    face(u - w, u + w, base + 1, base + h, -2.55, DEEP)
  }
  for (const u of [-11.8, -7.4, -3.7, 3.7, 7.4, 11.8]) {
    const [x, z] = spot(u, -0.8)
    k.lathe('rock', x, z, [[1.3, base + 1], [1, base + 1.7], [0.9, mid - 3.2], [0.98, mid - 2.6], [1.5, mid - 1.7]], CUT, 12)
    if (Math.abs(u) > 4) k.lathe('rock', x, z, [[1, mid + 1.6], [0.8, mid + 2.1], [0.72, base + tall - 5.2], [1.15, base + tall - 4.2]], CUT, 10)
  }
  block(-half, half, -3, 0.9, mid - 1.7, mid + 0.5, CUT)
  block(-half, half, -3, 0.4, mid + 0.5, mid + 1.6, CUT)
  // the low gable over the middle, and the halves of the broken one above
  const gable = (u0: number, u1: number, y0: number, y1: number, v: number) => {
    k.tri('rock', at(u0, y0, v), at(u1, y0, v), at((u0 + u1) / 2, y1, v), CUT)
    k.quad('rock', at(u0, y0, -3), at(u0, y0, v), at((u0 + u1) / 2, y1, v), at((u0 + u1) / 2, y1, -3), CUT)
    k.quad('rock', at(u1, y0, v), at(u1, y0, -3), at((u0 + u1) / 2, y1, -3), at((u0 + u1) / 2, y1, v), CUT)
  }
  gable(-5, 5, mid + 0.5, mid + 3.4, 1)
  for (const side of [-1, 1]) {
    const [u0, u1] = [Math.min(side * 5.6, side * half), Math.max(side * 5.6, side * half)]
    block(u0, u1, -3, 0.5, base + tall - 4.2, base + tall - 3, CUT)
    gable(u0, u1, base + tall - 3, base + tall - 0.6, 0.4)
  }
  const [x, z] = spot(0, -1.4)
  k.lathe('rock', x, z, [[3.4, mid + 1.6], [3, mid + 2.2], [2.8, base + tall - 5], [3.7, base + tall - 4.2], [3.6, base + tall - 3.4], [0.6, base + tall - 0.4], [0.95, base + tall + 0.5], [0, base + tall + 1.4]], CUT, 16)
  return [[-3, 2.4], [3, 2.4], [0, -2.2], [-9.5, 2.4], [9.5, 2.4]].map(([u, v]) => {
    const [p, q] = spot(u, v)
    return { u: p, v: q, y: base + 1.5, round: true }
  })
}

/** A temple of terraces, each smaller than the one below, with a gilded tower. */
function tiers(k: Kit, { outline, low, base }: Building, way: Spot): Lamp[] {
  const [BRICK, GILT] = ['#b5714d', '#d9a550']
  const box = boxOf(outline)
  const half = Math.min(box.long, box.deep) / 2
  const [cx, , cz] = box.at((box.a[0] + box.a[1]) / 2, 0, (box.b[0] + box.b[1]) / 2)
  const square = (h: number): Spot[] => [[cx - h, cz - h], [cx + h, cz - h], [cx + h, cz + h], [cx - h, cz + h]]
  let y = base
  const lamps: Lamp[] = []
  for (let tier = 0; tier < 5; tier++) {
    const [h, up] = [half * (1 - tier * 0.15), tier ? 3.4 : 8]
    for (const W of sides(square(h))) {
      const faces = W.facing[0] * way[0] + W.facing[1] * way[1] > 0.6
      const openings: Opening[] = tier ? [] : [
        { s: W.length / 2, w: 3.4, y0: y + 0.2, y1: y + 6, nx: 1, ny: 1, type: GLAZING.timber, sill: false, recess: 1.2 },
        ...[-0.3, 0.3].map((share) => ({ s: W.length * (0.5 + share), w: 1.6, y0: y + 1.6, y1: y + 4.4, nx: 1, ny: 1, type: GLAZING.timber, sill: false, recess: 0.6 }))]
      k.front('rock', W, tier ? y : Math.min(low, base) - FOUNDATION, y + up, openings, BRICK)
      if (!tier && faces) for (const side of [-1, 1]) {
        const [u, v] = W.spot(W.length / 2 + side * 3, 1.2)
        lamps.push({ u, v, y: base + 1, round: true })
      }
    }
    k.sweep('rock', square(h), [[0.05, y + up - 0.7], [0.45, y + up - 0.4], [0.45, y + up]], '#c98b62')
    k.cap('rock', square(h + 0.4), y + up, '#a5684a')
    for (const [x, z] of square(h * 0.94)) k.lathe('rock', x, z, [[0.9, y + up], [0.7, y + up + 1.3], [0.2, y + up + 2.2], [0, y + up + 3.4]], '#c98b62', 8)
    y += up
  }
  const r = half * 0.3
  k.lathe('rock', cx, cz, [[r, y], [r * 1.04, y + 3], [r * 0.9, y + 6], [r * 0.6, y + 9.5], [r * 0.3, y + 12], [r * 0.32, y + 12.8], [r * 0.1, y + 15], [0, y + 18.5]], GILT, 16)
  return lamps
}

/** A church: the building as it is, and a tower with a tall spire over its door. */
function spire(k: Kit, building: Building, look: TownLook, way: Spot): Lamp[] {
  const lamps = plainOwn(k, building, look, way, 'harl', '#dccbae')
  const { base, ridge } = building
  const W = entrance(sides(building.outline), way)
  const [x, z] = W.spot(W.length / 2 + Math.min(W.length / 2 + 2.6, 9), -2.4)
  const top = base + ridge * 1.7
  const pts: Spot[] = [[x - 2.8, z - 2.8], [x + 2.8, z - 2.8], [x + 2.8, z + 2.8], [x - 2.8, z + 2.8]]
  for (const S of sides(pts)) k.front('harl', S, base - FOUNDATION, top, [{ s: 2.8, w: 1.5, y0: top - 4.4, y1: top - 1.6, nx: 2, ny: 3 }, { s: 2.8, w: 1.1, y0: base + 6, y1: base + 8, nx: 2, ny: 2 }], '#e0d4bd')
  k.cornice(pts, top)
  k.lathe('slate', x, z, [[4.3, top + 0.2], [2, top + 4], [0.7, top + 12], [0, top + 17]], '#5b5450', 8)
  return lamps
}

export function ownBuilding(k: Kit, stand: Standing, told: Told): Lamp[] {
  const own = stand.own!
  const look = told.town!
  if (told.style === 'carved') return carved(k, own, stand, own.middle)
  if (told.style === 'tiers') return tiers(k, own, stand.way)
  if (told.style === 'spire') return spire(k, own, look, stand.way)
  return plainOwn(k, own, look, stand.way)
}

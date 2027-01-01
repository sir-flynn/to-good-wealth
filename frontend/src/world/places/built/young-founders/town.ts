import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, wall } from '../../kit/building/Walls'
import { chance, type Random } from '../../kit/random'
import { type Cell, Mass } from '../../plain/Mass'
import type { Work } from '../kind'
import { BEETHAM, DEANSGATE, GARDEN, KERB, LIBRARY, LIMES, PAINT, STREET } from './measures'
import { around, band, box, chimney, gabled, type Light, lights, pierced, rod, round } from './parts'
import { lantern } from './yard'

// Who stands round about: the small brick houses opposite with their shops and a pub, the old free library, flats with courts of birches,
// warehouses, the blocks along Deansgate, and the gardens with the gate of a Roman fort.

const { stone: STONE, slate: SLATE, iron: IRON } = PAINT
const BRICKS = ['#7b5347', '#866050', '#6f4a40', '#8d6755', '#785648']
const pick = <T>(list: readonly T[], random: Random) => list[Math.floor(random() * list.length)]

/** Walls with painted windows, and roofs, for all that is not seen from close by. */
interface Masses { walls: Mass; slates: Mass; flats: Mass }
type Box = readonly [u0: number, v0: number, u1: number, v1: number]

/** A block on the plan: its storeys, its walls and its roof: two slopes along its longer way, or flat within a parapet. */
export function block({ walls, slates, flats }: Masses, [u0, v0, u1, v1]: Box, base: number, storeys: number, storey: number, colour: string, { roof = 'flat' as 'flat' | 'pitched', tile = SLATE as string, pitch = 0.72, bay = 3.1, own = 1, attic = false } = {}) {
  const top = base + storeys * storey
  const cell = (long: number): Cell => [long / Math.max(1, Math.round(long / bay)), storey, storeys, own + long * 0.37]
  const end = roof === 'flat' ? top + 0.9 : top
  for (const W of around(box(u0, v0, u1, v1))) walls.wall(W.spot(0), W.spot(W.length), base - 3, base, end, colour, cell(W.length))
  if (roof === 'flat') {
    flats.cap(box(u0, v0, u1, v1), top + 0.3, '#77757a')
    const [wide, deep] = [u1 - u0, v1 - v0]
    if (!attic) { // what stands on every flat roof: a stair head, a tank, rooflights
      const [a, b] = [u0 + wide * (0.2 + (own * 7 % 1) * 0.4), v0 + deep * (0.25 + (own * 13 % 1) * 0.35)]
      for (const [p, q, w, d, high, tone] of [[a, b, 3.4, 3, 2.9, colour], [a + wide * 0.22, b + deep * 0.14, 2.4, 4, 1.7, '#8d9094'], [a - wide * 0.1, b + deep * 0.24, 1.4, 1.4, 1.2, '#8d9094']] as const) {
        for (const W of around(box(p, q, p + w, q + d))) walls.wall(W.spot(0), W.spot(W.length), top, top, top + high, tone)
        flats.cap(box(p, q, p + w, q + d), top + high, '#68676c')
      }
      return top
    }
    const [p, q, r, s] = [u0 + 3, v0 + 3, u1 - 3, v1 - 3]
    for (const W of around(box(p, q, r, s))) walls.wall(W.spot(0), W.spot(W.length), top, top + 0.3, top + 3.6, '#8d9094', cell(W.length))
    flats.cap(box(p, q, r, s), top + 3.6, '#6a696e')
    return top
  }
  const along = u1 - u0 >= v1 - v0
  const [p0, p1, q0, q1] = along ? [u0, u1, v0, v1] : [v0, v1, u0, u1]
  const [middle, over] = [(q0 + q1) / 2, 0.4]
  const ridge = top + (q1 - q0) / 2 * pitch
  const at = (p: number, y: number, q: number): Point => (along ? [p, y, q] : [q, y, p])
  const turned = (pts: Point[]) => (along ? pts : pts.reverse())
  const low = top - over * pitch
  slates.face(turned([at(p0 - 0.2, low, q1 + over), at(p1 + 0.2, low, q1 + over), at(p1 + 0.2, ridge, middle), at(p0 - 0.2, ridge, middle)]), tile)
  slates.face(turned([at(p1 + 0.2, low, q0 - over), at(p0 - 0.2, low, q0 - over), at(p0 - 0.2, ridge, middle), at(p1 + 0.2, ridge, middle)]), tile)
  walls.face(turned([at(p1, top, q1), at(p1, top, q0), at(p1, ridge - 0.05, middle)]), colour)
  walls.face(turned([at(p0, top, q0), at(p0, top, q1), at(p0, ridge - 0.05, middle)]), colour)
  if (q1 - q0 > 15) for (let p = p0 + 3; p < p1 - 3; p += 4.2) for (const side of [1, -1]) { // rooflights in rows
    const on = (x: number, t: number): Point => at(x, ridge - (ridge - top) * t + 0.12, middle + side * (q1 - q0) / 2 * t)
    const pts = [on(p, 0.62), on(p + 1.9, 0.62), on(p + 1.9, 0.3), on(p, 0.3)]
    flats.face((side > 0) === along ? pts : [pts[1], pts[0], pts[3], pts[2]], '#3b4450')
  }
  return ridge
}

interface House { u0: number; u1: number; storeys: number; storey: number; colour: string; shop: boolean; paint: string; blind?: string }

/** One of the small houses opposite, seen from the street: a shop below and sashes above, its door at one side. */
function house(k: Kit, { u0, u1, storeys, storey, colour, shop, paint, blind }: House, random: Random) {
  const [front, back] = [STREET.fronts, STREET.fronts + 9]
  const W = wall([u0, front], [u1, front])
  const [L, ground, top] = [W.length, 3.5, 3.5 + (storeys - 1) * storey]
  const bays = L > 6.3 ? 3 : 2
  const windows: Opening[] = Array.from({ length: (storeys - 1) * bays }, (_, i) => {
    const level = Math.floor(i / bays)
    const y0 = ground + level * storey + 0.75
    return { s: (i % bays + 0.5) * L / bays, w: bays > 2 ? 1.05 : 1.2, y0, y1: y0 + (level === storeys - 2 ? 1.5 : 1.85), nx: 2, ny: 2, type: GLAZING.sashes, head: true, floor: level + 1 }
  })
  k.trim = { finish: 'ashlar', colour: '#b9a684', reveal: '#8f7f66' }
  k.front('bond', W, ground, top, windows, colour)
  k.block('ashlar', W, 0, L, top - 0.35, top + 0.05, 0, 0.22, '#a8946f')
  if (shop) {
    const door = random() < 0.5 ? 0.55 : L - 1.55
    k.face('painted', W, 0, L, 0, ground, -0.5, '#2a2624')
    k.quad('painted', W.at(L, ground - 0.45, 0), W.at(0, ground - 0.45, 0), W.at(0, ground - 0.45, -0.5), W.at(L, ground - 0.45, -0.5), '#5a5248')
    const [a, b] = door < 1 ? [1.75, L - 0.3] : [0.3, L - 1.75]
    const glow = pick(['#d9b06a', '#c99a6a', '#b9b48c', '#d0a080'], random)
    const pane = (s0: number, s1: number, y0: number, y1: number, out: number) => k.quad('shop', W.at(s1, y0, out), W.at(s0, y0, out), W.at(s0, y1, out), W.at(s1, y1, out), glow, [[-s1, y0], [-s0, y0], [-s0, y1], [-s1, y1]])
    pane(a, b, 0.65, 2.75, -0.04)
    pane(door + 0.12, door + 0.88, 0.9, 2.1, -0.42)
    k.block('painted', W, door, door + 0.12, 0, 2.3, -0.5, -0.38, paint)
    k.block('painted', W, door + 0.88, door + 1, 0, 2.3, -0.5, -0.38, paint)
    k.block('painted', W, door + 0.12, door + 0.88, 0, 0.9, -0.5, -0.4, paint)
    k.block('painted', W, a - 0.08, b + 0.08, KERB, 0.65, -0.3, 0.05, paint)
    const n = Math.max(2, Math.round((b - a) / 1.3))
    for (let i = 0; i <= n; i++) k.block('painted', W, a + (b - a) * i / n - 0.04, a + (b - a) * i / n + 0.04, 0.65, 2.75, -0.1, 0.04, paint)
    for (const s of [0, L - 0.28]) k.block('painted', W, s, s + 0.28, 0, ground, -0.5, 0.1, paint)
    k.block('painted', W, 0, L, 2.75, ground - 0.1, -0.1, 0.12, paint)
    k.block('painted', W, 0.35, L - 0.35, 2.92, 3.2, 0.12, 0.14, '#cdbf9f')
    k.block('painted', W, -0.02, L + 0.02, ground - 0.1, ground + 0.06, -0.05, 0.3, paint)
    if (blind) {
      const [low, out] = [2.35, 1.25]
      k.quad('awning', W.at(b, low, out), W.at(a, low, out), W.at(a, 2.95, 0.13), W.at(b, 2.95, 0.13), blind)
      k.quad('awning', W.at(b, low - 0.22, out), W.at(a, low - 0.22, out), W.at(a, low, out), W.at(b, low, out), blind)
    }
  } else {
    const door = L * (random() < 0.5 ? 0.22 : 0.78)
    const at = L - door
    k.front('bond', W, 0, ground, [{ s: at, w: 1.5, y0: 0.9, y1: 2.7, nx: 2, ny: 2, head: true }], colour)
    k.block('painted', W, door - 0.5, door + 0.5, 0.15, 2.3, 0, 0.06, paint)
    k.block('lit', W, door - 0.45, door + 0.45, 2.36, 2.7, 0, 0.05, '#c98f4a')
    for (const s of [door - 0.68, door + 0.5]) k.block('ashlar', W, s, s + 0.18, 0, 2.8, 0, 0.12, STONE)
    k.block('ashlar', W, door - 0.8, door + 0.8, 2.8, 3, 0, 0.3, STONE)
  }
  // its other sides, its roof and its chimney
  for (const [p, q] of [[[u1, front], [u1, back]], [[u0, back], [u0, front]]] as const) k.face('bond', wall(p, q), 0, back - front, 0, top, 0, colour)
  const rear = Array.from({ length: storeys * 2 }, (_, i): Opening => ({ s: (i % 2 + 0.5) * L / 2, w: 0.95, y0: 0.9 + Math.floor(i / 2) * 3, y1: 2.3 + Math.floor(i / 2) * 3, nx: 2, ny: 2, floor: 1 }))
  k.front('bond', wall([u1, back], [u0, back]), 0, top, k.fine ? rear : [], colour)
  const ridge = top + 3.1
  gabled(k, 'slate', [u0, front, u1, back], top, ridge, 'u', SLATE, { ends: 0.02, over: 0.3 })
  const middle = (front + back) / 2
  k.tri('bond', [u1, top, back], [u1, top, front], [u1, ridge - 0.06, middle], colour)
  k.tri('bond', [u0, top, front], [u0, top, back], [u0, ridge - 0.06, middle], colour)
  chimney(k, [u1 - 0.1, middle], [0.75, 1.5], top + 1.2, ridge + 1, { colour, pots: 3, along: false })
}

/** The public house at the corner of the gardens: green tiles below, brick above, lanterns, and a sign that swings with a beehive on it. */
function pub(k: Kit, all: Light[]) {
  const [u0, u1, v0, v1] = [GARDEN.u1, GARDEN.u1 + 10, STREET.fronts, STREET.fronts + 11]
  const [TILE, TOP, GROUND] = ['#2c4a3c', 10.2, 3.9]
  const sides = around(box(u0, v0, u1, v1))
  k.trim = { finish: 'ashlar', colour: STONE, reveal: '#a8946f' }
  sides.forEach((W, i) => {
    const open = i === 1 || i === 2 // to the gardens and to the street
    const n = Math.round(W.length / 2.9)
    const row = (y0: number, y1: number, floor: number): Opening[] => Array.from({ length: n }, (_, j) => ({ s: (j + 0.5) * W.length / n, w: 1.25, y0, y1, nx: 2, ny: 3, floor, head: true }))
    k.front('bond', W, GROUND, TOP, open || (i === 0 && k.fine) ? [...row(4.7, 6.7, 1), ...row(7.8, 9.3, 2)] : [], '#7f4c3e')
    if (!open) return k.face('bond', W, 0, W.length, 0, GROUND, 0, '#7f4c3e')
    const holes = Array.from({ length: n }, (_, j) => ({ s: (j + 0.5) * W.length / n, w: 1.95, y0: i === 2 && j === 1 ? 0.15 : 1.1, y1: 3.1 }))
    pierced(k, 'gloss', W, 0, GROUND, holes, TILE)
    holes.forEach(({ s, w, y0, y1 }) => {
      k.quad('shop', W.at(s + w / 2, y0, -0.2), W.at(s - w / 2, y0, -0.2), W.at(s - w / 2, y1, -0.2), W.at(s + w / 2, y1, -0.2), '#d8923f', [[-s - w / 2, y0], [-s + w / 2, y0], [-s + w / 2, y1], [-s - w / 2, y1]])
      for (const x of [-w / 2, -0.04, w / 2 - 0.08]) k.block('boards', W, s + x, s + x + 0.08, y0, y1, -0.2, 0.04, '#5b3a25')
      for (const y of [y0, 2.45, y1 - 0.08]) k.block('boards', W, s - w / 2, s + w / 2, y, y + 0.08, -0.2, 0.02, '#5b3a25')
    })
    k.block('ashlar', W, 0, W.length, GROUND - 0.45, GROUND, 0, 0.16, '#20382e')
    k.block('ashlar', W, 0, W.length, GROUND, GROUND + 0.16, 0, 0.3, STONE)
    for (let j = 0; j <= n; j++) {
      const s = Math.min(W.length - 0.15, Math.max(0.15, j * W.length / n))
      k.block('gloss', W, s - 0.15, s + 0.15, 0, GROUND - 0.4, 0, 0.1, '#1f3a2e')
      const lamp = W.at(s, 3.05, 0.5)
      if (j % 2 === 0) {
        lantern(k, lamp, 1)
        rod(k, 'iron', W.at(s, 3.05, 0), lamp, 0.025, IRON)
        all.push({ at: [lamp[0], 3.5, lamp[2]], colour: '#ffb56a', glow: 1.2, reach: 3.6, ground: KERB, strength: 0.28 })
      }
    }
    k.block('ashlar', W, 0, W.length, TOP - 0.3, TOP + 0.15, 0, 0.3, STONE)
  })
  const [m, ridge] = [(v0 + v1) / 2, TOP + 3.9]
  const [a, b, c, d]: Point[] = [[u0 - 0.35, TOP, v1 + 0.35], [u1 + 0.1, TOP, v1 + 0.35], [u1 + 0.1, TOP, v0 - 0.35], [u0 - 0.35, TOP, v0 - 0.35]]
  const [p, q]: Point[] = [[u0 + 4.5, ridge, m], [u1 + 0.1, ridge, m]]
  k.quad('slate', a, b, q, p, SLATE)
  k.quad('slate', c, d, p, q, SLATE)
  k.tri('slate', d, a, p, SLATE)
  k.tri('bond', [u1, TOP, v1], [u1, TOP, v0], [u1, ridge, m], '#7f4c3e')
  chimney(k, [u0 + 1.2, v1 - 1.4], [1.9, 0.9], TOP - 0.3, ridge + 0.6, { colour: '#7f4c3e', pots: 4 })
  // the sign
  const [su, sv] = [u0 + 1.2, v0 - 1]
  rod(k, 'iron', [su, 6.9, v0], [su, 6.9, v0 - 1.7], 0.035, IRON)
  k.box('painted', [su - 0.04, 5.5, sv - 0.55], [su + 0.04, 6.8, sv + 0.45], '#1f3a2e', '')
  for (const x of [-1, 1]) for (let i = 0; i < 4; i++) k.box('painted', [su + x * 0.05 - 0.01, 5.72 + i * 0.2, sv - 0.05 - 0.3 + i * 0.06], [su + x * 0.05 + 0.01, 5.89 + i * 0.2, sv - 0.05 + 0.3 - i * 0.06], '#d9a441', '')
}

/** The row opposite, each house with a width, a height and a colour of its own. */
function opposite(work: Work, masses: Masses, all: Light[]) {
  const { k, whole } = work
  const random = chance(1838)
  k.group = 'own houses opposite'
  pub(k, all)
  const paints = ['#2f4a4c', '#5a2530', '#26324a', '#6b5a3a', '#3d3a38', '#7a4a2f']
  let u = GARDEN.u1 + 10
  for (let i = 0; u < DEANSGATE[0] - 17; i++) {
    const wide = 5.2 + random() * 1.9
    const each: House = { u0: u, u1: u + wide, storeys: i % 4 === 2 ? 4 : 3, storey: 2.75 + random() * 0.35, colour: BRICKS[(i * 3 + 1) % 5], shop: i % 5 !== 3, paint: paints[i % 6], blind: i % 3 === 0 ? ['#7d2f48', '#c8b27a', '#37526b'][i % 2 + (i > 6 ? 1 : 0)] : undefined }
    if (whole || u < 40) house(k, each, random)
    else block(masses, [u, STREET.fronts, u + wide, STREET.fronts + 9], 0, each.storeys, 3.2, each.colour, { roof: 'pitched', own: i })
    u += wide
  }
  // the corner of Deansgate, in stone, and the row on the far side of the gardens
  block(masses, [u, STREET.fronts, DEANSGATE[0], STREET.fronts + 20], 0, 4, 3.7, '#a8946f', { own: 7.3, attic: true })
  for (let w = STREET.west, i = 0; w < GARDEN.u0 - 4; i++) {
    const wide = Math.min(6 + random() * 3, GARDEN.u0 - w)
    block(masses, [w, STREET.fronts, w + wide, STREET.fronts + 10], 0, 3, 3.1 + random() * 0.4, pick(BRICKS, random), { roof: 'pitched', own: i + 20 })
    w += wide
  }
}

/** The free library of 1882 at the corner behind the upper market: buff stone, tall windows under round arches, and a round corner to Deansgate. */
function library({ k, whole }: Work) {
  const { u0, u1, v0, v1 } = LIBRARY
  const [BUFF, PALE] = [PAINT.buff, '#c8b48e']
  k.group = 'own library'
  k.trim = { finish: 'ashlar', colour: PALE, reveal: '#9a8562' }
  const ring = box(u0, v0, u1, v1)
  around(ring).forEach((W) => {
    const n = Math.round(W.length / 3.6)
    const spots = Array.from({ length: n }, (_, i) => (i + 0.5) * W.length / n)
    const row = (y0: number, y1: number, w: number, floor: number) => spots.map((s): Opening => ({ s, w, y0, y1, nx: 2, ny: 4, floor, type: GLAZING.plate }))
    k.front('ashlar', W, -1, 16, [...row(1.4, 4.2, 1.7, 0), ...row(6.4, 9.8, 1.6, 1), ...row(12, 14.4, 1.3, 2)], BUFF)
    if (whole) for (const s of spots) for (const [y, r] of [[4.2, 0.85], [9.8, 0.8]]) {
      const head = round(0, y, r, 8, 0, Math.PI)
      band(k, 'ashlar', W, s, round(0, y, r + 0.32, 8, 0, Math.PI), head, 0, 0.16, PALE)
      for (let i = 0; i < 8; i++) k.tri('lit', W.at(s, y, 0.02), W.at(s - head[i][0], head[i][1], 0.02), W.at(s - head[i + 1][0], head[i + 1][1], 0.02), '#8a6236')
    }
  })
  for (const [y, out] of [[5.5, 0.25], [11.2, 0.25], [15.4, 0.7]]) k.sweep('ashlar', ring, [[0, y - 0.3], [out, y], [out, y + 0.35], [0, y + 0.5]], PALE)
  const inner = [[u1 - 5, v1 - 5], [u0 + 5, v1 - 5], [u0 + 5, v0 + 5], [u1 - 5, v0 + 5]] as Spot[]
  ring.forEach((a, i) => {
    const [b, c, d] = [ring[(i + 1) % 4], inner[(i + 1) % 4], inner[i]]
    k.quad('slate', [b[0], 16, b[1]], [a[0], 16, a[1]], [d[0], 20, d[1]], [c[0], 20, c[1]], SLATE)
  })
  k.cap('lead', inner, 20, '#6b6a6e')
  k.lathe('ashlar', u1 - 0.6, v1 - 0.6, [[2.6, 0], [2.6, 15.4], [3, 15.6], [3, 16.2], [2.5, 16.3], [2.5, 18.6], [2.8, 18.8]], BUFF, whole ? 16 : 8)
  k.lathe('slate', u1 - 0.6, v1 - 0.6, [[2.9, 18.8], [2, 21], [0.9, 23.4], [0, 25.5]], SLATE, whole ? 16 : 8)
}

/** Blocks along Deansgate and behind, warehouses in the south, and the flats in the north. */
function blocks(masses: Masses) {
  const random = chance(1761)
  const own = () => random() * 90 + 1
  // flats round courts, yellow and red, in rows to the north
  for (const [v, colour] of [[-51, '#805c50'], [-78, '#b39a6c'], [-106, '#7b5447']] as const) for (let u = -122; u < 50; u += 31) block(masses, [u, v, u + 24, v + 9.5], 0, 3, 2.9, colour, { roof: 'pitched', pitch: 0.62, own: own(), tile: '#5b5653', bay: 2.9 })
  for (let u = -122; u < 50; u += 62) block(masses, [u + 24, -69, u + 32, -52], 0, 3, 2.9, '#805c50', { roof: 'pitched', pitch: 0.62, own: own(), tile: '#5b5653' })
  // both sides of Deansgate
  const walls = ['#a8946f', '#7f4d40', '#b8a888', '#865d4c', '#9a8d78', '#6c4a41']
  for (const [u0, u1, from, to] of [[109.5, 130, -128, 150], [70, 90.5, -130, -68], [72, 90.5, 56, 150]]) for (let v = from, i = Math.floor(u0); v < to; i++) {
    const wide = Math.min(11 + random() * 12, to - v)
    block(masses, [u0, v, u1, v + wide], 0, 4 + Math.floor(random() * 2), 3.5 + random() * 0.3, walls[i % 6], { own: own(), attic: random() < 0.5, roof: random() < 0.35 && wide < 17 ? 'pitched' : 'flat', pitch: 0.6 })
    v += wide
  }
  // warehouses in three rows behind the houses opposite, and on the far side of the gardens
  for (let row = 0; row < 3; row++) for (const [from, to] of [[-8, 68], [-120, -68]]) for (let u = from + row * 2; u < to - 12; ) {
    const wide = Math.min(24 + random() * 16, to - u)
    const v = STREET.fronts + 13 + row * 27 + random() * 2
    block(masses, [u, v, u + wide, v + 17 + random() * 4], 0, (from < -60 ? 3 : 4) + (row + Math.floor(u)) % 2, 3.7, pick(BRICKS, random), { roof: wide < 27 ? 'flat' : 'pitched', pitch: 0.5, own: own(), bay: 3.6 })
    u += wide + 4
  }
  const [u, v] = BEETHAM // the hotel at the foot of the tower
  block(masses, [u - 16, v - 20, u + 20, v + 22], 0, 4, 3.8, '#8d8f90', { own: 3.3, bay: 2.4 })
  // more to the west and beyond Deansgate, a block to every street
  const more = (u0: number, v0: number, wide: number, deep: number) => block(masses, [u0, v0, u0 + wide, v0 + deep], 0, 4 + Math.floor(random() * 3), 3.6, pick(walls, random), { own: own(), attic: true })
  for (let at = -108; at < 110; at += 37) more(-174 + random() * 5, at, 34, 25 + random() * 4)
  for (let at = -36; at < 130; at += 41) {
    if (Math.abs(at - v) > 44 || at > v + 40) more(140, at, 33, 24)
    more(184 + random() * 4, at + 8, 30, 27)
  }
}

/** The long railway warehouse of 1898: dark red brick with bands of white brick where its letters run, which are left out. */
function warehouse({ k }: Work, { walls, flats }: Masses) {
  const [u0, v0, u1, v1] = [134, -132, 216, -64]
  const top = 26
  for (const W of around(box(u0, v0, u1, v1))) {
    walls.wall(W.spot(0), W.spot(W.length), -2, 0, top, '#6b483e', [W.length / Math.round(W.length / 4.6), 5.2, 5, 31])
    k.group = 'own long warehouse'
    for (const y of [20.8, 24.6]) k.block('painted', W, 2, W.length - 2, y, y + 1.2, 0, 0.12, '#cfc9ba')
    k.block('painted', W, 0, W.length, top - 0.2, top + 0.5, 0, 0.5, '#6b382c')
  }
  flats.cap(box(u0, v0, u1, v1), top + 0.1, '#6d6b6e')
}

/** The gardens: lawn, limes, a low wall to the street, and the north gate of the fort, built anew on its old foundations. */
function gardens(work: Work) {
  const { k, plant, flowers, whole, detail } = work
  const { u0, u1, v0 } = GARDEN
  k.group = 'own gardens'
  const [RED, PALE] = ['#a5806a', '#b8967c']
  // two square towers, a wall between them with two arches, and battlements all round
  const [gu, gv, deep] = [-38, 62, 4]
  const teeth = (a: number, b: number, y: number, v: number, along = true) => {
    for (let s = a; s < b - 0.5; s += 1.5) k.box('ashlar', along ? [s, y, v - 0.3] : [v - 0.3, y, s], along ? [Math.min(b, s + 0.85), y + 0.95, v + 0.3] : [v + 0.3, y + 0.95, Math.min(b, s + 0.85)], PALE)
  }
  for (const side of [-1, 1]) {
    const c = gu + side * 6.4
    k.box('ashlar', [c - 2.4, -0.5, gv - deep / 2 - 0.6], [c + 2.4, 9.4, gv + deep / 2 + 0.6], RED)
    for (const v of [gv - deep / 2 - 0.35, gv + deep / 2 + 0.35]) teeth(c - 2.4, c + 2.4, 9.4, v)
    for (const u of [c - 2.1, c + 2.1]) teeth(gv - deep / 2 - 0.6, gv + deep / 2 + 0.6, 9.4, u, false)
    for (const y of [3.4, 6.2]) for (const v of [gv - deep / 2 - 0.62, gv + deep / 2 + 0.62]) k.box('painted', [c - 0.4, y, v - 0.03], [c + 0.4, y + 1.3, v + 0.03], '#2a2320', '')
  }
  for (const front of [gv - deep / 2, gv + deep / 2]) {
    const W = front < gv ? wall([gu - 4, front], [gu + 4, front]) : wall([gu + 4, front], [gu - 4, front])
    pierced(k, 'ashlar', W, -0.5, 6.6, [{ s: 2.1, w: 2.7, y0: -0.5, y1: 4.3 }, { s: 5.9, w: 2.7, y0: -0.5, y1: 4.3 }], RED)
    for (const s of [2.1, 5.9]) {
      const head = round(0, 2.95, 1.35, 8, 0, Math.PI)
      // the corners over the round of each arch
      for (let i = 0; i < 8; i++) {
        const [a, b] = [head[i], head[i + 1]]
        k.quad('ashlar', W.at(s - a[0], a[1], 0), W.at(s - a[0], 4.3, 0), W.at(s - b[0], 4.3, 0), W.at(s - b[0], b[1], 0), RED)
      }
      band(k, 'ashlar', W, s, round(0, 2.95, 1.8, 8, 0, Math.PI), head, -deep / 2, 0.1, PALE, '#7a6252')
    }
    teeth(gu - 4, gu + 4, 6.6, front + Math.sign(gv - front) * 0.3)
  }
  k.box('ashlar', [gu - 4, 6, gv - deep / 2], [gu + 4, 6.6, gv + deep / 2], RED, '')
  for (const u of [gu - 4, gu, gu + 4]) k.box('ashlar', [u - 0.5, -0.5, gv - deep / 2 + 0.02], [u + 0.5, 6, gv + deep / 2 - 0.02], RED)
  // the wall to the street, with a way in
  const v = v0 + 0.5
  for (const [a, b] of [[u0, -43], [-38, u1]]) {
    k.box('bond', [a, -0.3, v - 0.17], [b, 0.7, v + 0.17], BRICKS[0])
    k.box('ashlar', [a - 0.05, 0.7, v - 0.23], [b + 0.05, 0.84, v + 0.23], STONE, '')
    k.quad('railing', [a, 0.84, v], [b, 0.84, v], [b, 1.75, v], [a, 1.75, v], IRON, [[a, 0], [b, 0], [b, 1], [a, 1]])
  }
  const random = chance(79)
  const limes = LIMES.map((at) => ({ at, high: 10.5 + random() * 2.5, wide: 3 + random() * 0.6 }))
  plant('broad', limes.filter(({ at: [, w] }) => w < 60), 2)
  plant('broad', limes.filter(({ at: [, w] }) => w >= 60), 1)
  plant('birch', Array.from({ length: 22 }, (_, i) => ({ at: [-112 + i * 7.6 + random() * 3, [-63, -92, -66, -118][i % 4] + random() * 4] as const, high: 8 + random() * 3 })), 1)
  plant('broad', [-130, 86].flatMap((u) => [-13, 5, 24].map((w) => ({ at: [u + random() * 2, w] as const, high: 8 + random() * 4 }))), 1)
  flowers(Array.from({ length: 420 }, () => ({ at: [u0 + 2 + random() * (u1 - u0 - 4), v0 + 2 + random() * 1.1] as const, size: 0.24 + random() * 0.1, colour: ['#8a4a6a', '#c9973f', '#b4553a', '#6d8a4c', '#e2d9c0'][Math.floor(random() * 5)] })).filter(({ at: [u] }, i) => (u < -44 || u > -37) && (whole || i % 2)), 'flower', detail.shadows !== false)
}

export function town(work: Work) {
  const masses: Masses = { walls: new Mass(true), slates: new Mass(), flats: new Mass() }
  const all: Light[] = []
  opposite(work, masses, all)
  library(work)
  blocks(masses)
  warehouse(work, masses)
  gardens(work)
  lights(work, all, 'own town lamps')
  const { to, detail } = work
  const casts = detail.shadows !== false
  for (const [name, finish, mass] of [['walls', 'facade', masses.walls], ['slates', 'slate', masses.slates], ['roofs', 'lead', masses.flats]] as const) to.add(mass.shape()!, { name: `own town ${name}`, frame: 'building', finish, casts, receives: true })
}

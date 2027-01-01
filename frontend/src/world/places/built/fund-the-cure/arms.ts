import type { Spot } from '../../kit/building/Faces'
import { type Kit, offset } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { rect } from '../curves'
import { anybody, type Somebody, setPeople } from './figures'
import { BAND, BRONZE, COPPER, DEEP, floorOf, HEAD, innerAt, LAB, LONG, ROOF, STEEL, STOREYS, TIMBER, WHITE } from './measures'
import { clockwise, rod, solid, strip } from './parts'

const PANE = 1.6
const OVER = 1.6

/** Every upright pane of an outline on one floor, so that whole panes meet at its corners. */
export function glaze(k: Kit, finish: string, line: readonly Spot[], y0: number, y1: number, closed = true) {
  line.slice(0, closed ? undefined : -1).forEach((a, i) => {
    const W = wall(a, line[(i + 1) % line.length])
    const panes = Math.max(1, Math.round(W.length / PANE))
    k.quad(finish, W.at(W.length, y0), W.at(0, y0), W.at(0, y1), W.at(W.length, y1), '#ffffff', [[panes, 0], [0, 0], [0, y1 - y0], [panes, y1 - y0]])
  })
}

/** Slim steel fins before every second joint of the glass. */
function fins(k: Kit, line: readonly Spot[], y0: number, y1: number, fine: boolean) {
  line.forEach((a, i) => {
    const W = wall(a, line[(i + 1) % line.length])
    const panes = Math.round(W.length / PANE)
    for (let n = 0; n <= panes; n += fine ? 1 : 2) {
      const s = Math.min(W.length - 0.04, Math.max(0.04, n * W.length / panes))
      k.block('painted', W, s - 0.03, s + 0.03, y0, y1, 0.02, n % 2 ? 0.1 : 0.26, '#a5a9ab', 'tb')
    }
  })
}

const outline = (side: number) => strip(side, 0, DEEP, -LONG, LONG)

/** The steel, the roof and all else of both arms that is not glass. */
export function arms(work: Work) {
  const { k, detail, whole } = work
  for (const side of [-1, 1]) {
    const ring = outline(side)
    k.group = 'own arms'
    k.sweep('painted', ring, [[0.1, -0.4], [0.1, floorOf(0)], [0, floorOf(0)]], '#6d6f70')
    for (let floor = 0; floor < STOREYS; floor++) {
      const [y, top] = [floorOf(floor) + LAB, floorOf(floor) + LAB + BAND]
      if (floor) k.sweep('painted', ring, [[0, y - LAB - 0.01], [0.06, y - LAB - 0.01], [0.06, y - LAB + 0.1], [0, y - LAB + 0.1]], '#4d5052') // the floor, as a thin dark line
      k.sweep('band', ring, [[0, y], [0.34, y], [0.34, top - 0.02], [0, top - 0.02]], STEEL)
      k.sweep('gilt', ring, [[0.34, y + 0.5], [0.38, y + 0.5], [0.38, y + 0.57], [0.34, y + 0.57]], BRONZE)
      fins(k, ring, y - LAB + 0.1, y, detail.mouldings)
    }
    k.group = 'own roofs'
    k.sweep('eaves', ring, [[0.3, HEAD], [OVER, HEAD + 0.2]], WHITE)
    k.sweep('painted', ring, [[OVER, HEAD + 0.2], [OVER, ROOF - 0.03], [OVER - 0.25, ROOF], [OVER - 0.5, ROOF - 0.08]], WHITE)
    k.cap('concrete', offset(ring, OVER - 0.5), ROOF - 0.08, '#a9a69d')
    rooflights(work, side)
  }
  restaurant(work)
  if (whole) panels(k)
}

/** Low rooflights over the offices, which shine a little in the evening. */
function rooflights({ k }: Work, side: number) {
  for (const v of side < 0 ? [-23, -15, -7, 1] : [-23, -15, -7, 1, 9, 17]) {
    const ring = strip(side, 8.1, 11.9, v, v + 5)
    solid(k, 'painted', ring, ROOF - 0.1, ROOF + 0.6, WHITE, '')
    k.sweep('painted', ring, [[0, ROOF + 0.6], [0.1, ROOF + 0.6], [0.1, ROOF + 0.7], [-0.25, ROOF + 0.72]], WHITE)
    k.cap('glowing', offset(ring, -0.25), ROOF + 0.7, '#a98f6c')
  }
}

/** Panels for the sun on the right arm, in rows that lean to the south. */
function panels(k: Kit) {
  for (let v = -24; v < 24; v += 2.6) for (const [near, far] of [[1.6, 6.8], [13.2, 18.4]]) {
    const [a, b] = [innerAt(v) + near, innerAt(v) + far]
    k.quad('gloss', [a, ROOF + 0.12, v + 0.75], [b, ROOF + 0.12, v + 0.75], [b, ROOF + 0.5, v - 0.75], [a, ROOF + 0.5, v - 0.75], '#141b2a')
    k.quad('painted', [b, ROOF - 0.05, v - 0.76], [a, ROOF - 0.05, v - 0.76], [a, ROOF + 0.5, v - 0.76], [b, ROOF + 0.5, v - 0.76], '#8b8e90')
  }
}

/** The restaurant on the front of the left arm: a timber deck behind a glass rail, four round tables under parasols, and a small bar. */
function restaurant(work: Work) {
  const { k, lamps, whole, flowers } = work
  const [u0, u1, v0, v1] = [-innerAt(20) - 18.2, -innerAt(20) - 1.2, 15, 28]
  const deck = ROOF + 0.12
  k.group = 'own restaurant'
  solid(k, 'boards', rect(u0, v0, u1, v1), ROOF - 0.1, deck, TIMBER)
  // the bar: a white roof on posts over a lit counter
  solid(k, 'painted', rect(u0 + 3, v0 - 3.4, u1 - 3, v0 + 1), deck + 2.7, deck + 2.95, WHITE)
  k.quad('eaves', [u0 + 3, deck + 2.7, v0 - 3.4], [u1 - 3, deck + 2.7, v0 - 3.4], [u1 - 3, deck + 2.7, v0 + 1], [u0 + 3, deck + 2.7, v0 + 1], WHITE)
  for (const u of [u0 + 3.2, (u0 + u1) / 2, u1 - 3.2]) for (const v of [v0 - 3.2, v0 + 0.8]) rod(k, 'painted', [u, deck - 0.2, v], [u, deck + 2.7, v], 0.06, WHITE, 5)
  k.quad('offices', [u0 + 3.4, deck - 0.1, v0 - 2.9], [u1 - 3.4, deck - 0.1, v0 - 2.9], [u1 - 3.4, deck + 2.7, v0 - 2.9], [u0 + 3.4, deck + 2.7, v0 - 2.9], '#c9b394')
  k.box('boards', [u0 + 4.5, deck, v0 - 0.9], [u1 - 4.5, deck + 1.05, v0 - 0.3], '#8a6139')
  const guests: Somebody[] = []
  const tables: Spot[] = [[0.2, 0.34], [0.72, 0.3], [0.3, 0.76], [0.8, 0.74]].map(([a, b]): Spot => [u0 + (u1 - u0) * a, v0 + 1 + (v1 - v0 - 1) * b])
  tables.forEach(([u, v], i) => {
    k.lathe('painted', u, v, [[0.28, deck], [0.28, deck + 0.05], [0.05, deck + 0.07], [0.05, deck + 0.72], [0.62, deck + 0.72], [0.62, deck + 0.76], [0, deck + 0.76]], '#d8d2c4', whole ? 14 : 8)
    rod(k, 'painted', [u, deck + 0.7, v], [u, deck + 2.75, v], 0.03, '#6b5540', 5)
    k.lathe('parasol', u, v, [[1.62, deck + 2.16], [1.66, deck + 2.3], [0.9, deck + 2.56], [0, deck + 2.8]], i % 2 ? '#8f4630' : '#66304e', 8)
    k.lathe('glowing', u, v, [[0.05, deck + 0.78], [0.06, deck + 0.9], [0, deck + 0.95]], '#ffbf80', 5)
    for (let n = 0; n < 3; n++) {
      const a = i * 1.1 + n * 2.1
      const [x, z] = [u + Math.sin(a) * 1.05, v + Math.cos(a) * 1.05]
      k.box('boards', [x - 0.22, deck + 0.4, z - 0.22], [x + 0.22, deck + 0.46, z + 0.22], '#7d5a38', '')
      if (whole ? (i + n) % 4 : i === 2 && n < 1) guests.push({ u: x, v: z, y: deck, turn: a + Math.PI, pose: n % 2 ? 'argue' : 'sit', ...anybody(i * 3 + n) })
    }
  })
  guests.push({ u: u0 + 7, v: v0 - 1.6, y: deck, pose: 'work', ...anybody(4), coat: '#26282c' })
  if (whole) guests.push({ u: u1 - 1.3, v: v1 - 0.8, y: deck, turn: 0.5, ...anybody(8) }, { u: u1 - 2, v: v1 - 0.7, y: deck, turn: 0.1, ...anybody(13) })
  setPeople(work, guests, 'people on the roof')
  const green: { at: readonly [number, number]; y: number; size: number; colour: string }[] = []
  // planters along the back and both sides, and the copper on the glass rail
  for (const [a, b] of [[u0 + 0.1, u0 + 0.7], [u1 - 0.7, u1 - 0.1]]) {
    k.box('painted', [a, deck, v0 + 1.6], [b, deck + 0.5, v0 + 7], '#55585a')
    green.push(...Array.from({ length: 26 }, (_, i) => ({ at: [(a + b) / 2 + Math.sin(i * 5) * 0.2, v0 + 1.8 + i * 0.2] as const, y: deck + 0.5 + Math.abs(Math.sin(i * 3)) * 0.12, size: 0.55, colour: ['#5d7a34', '#7f9a44', '#9c8ab0'][i % 3] })))
  }
  flowers(green, 'hedge')
  const rail = clockwise(rect(u0, v0, u1, v1))
  rail.forEach(([u, v], i) => rod(k, 'gilt', [u, deck + 1.1, v], [rail[(i + 1) % 4][0], deck + 1.1, rail[(i + 1) % 4][1]], 0.035, COPPER, 5))
  lamps.push({ u: u0 + 5, v: v0 + 0.4, y: deck + 2.45, round: true }, { u: u1 - 5, v: v0 + 0.4, y: deck + 2.45, round: true })
}

/** The panes of both arms, and of the rail round the restaurant. */
export function armGlass(k: Kit) {
  for (const side of [-1, 1]) for (let floor = 0; floor < STOREYS; floor++) glaze(k, 'panes', outline(side), floorOf(floor) + 0.1, floorOf(floor) + LAB)
  glaze(k, 'panes', clockwise(rect(-innerAt(20) - 18.2, 15, -innerAt(20) - 1.2, 28)), ROOF + 0.14, ROOF + 1.2)
}

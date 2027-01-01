import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { arch, column, entablature, flight, ionic, rail, shapeFrom, soffit, surround, winding } from '../../kit/building/classical'
import { arc, type Kit, offset } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { BAYS, BOW, CAPITALS, CORNICE, DRIVE, EAST, GRASS, IRON, NORTH, PORCH, RAIL, ROOF, SECOND, SHADE, SOUTH, STATE, STONE, WEST, WHITE } from './measures'

const RAD = Math.PI / 180
const PAINT = 'painted'
const CAPITAL = 0.72
/** How far the flat columns stand out from the wall, and the tones of their edges and of the wall beside them. */
const [PILASTER, GROOVE, EDGE] = [0.25, '#d3cdc0', '#bdb6a8']
const BRONZE = '#3a3024'
type Head = 'gable' | 'bow'

interface Front { bays: readonly number[]; /** Where flat columns stand between them. */ pilasters?: readonly number[]; heads?: (i: number) => Head; ground?: number; low?: boolean; doors?: boolean; colour?: string; /** Bays with a window on the second floor alone, as over a door. */ over?: readonly number[] }

/** One wall of the house: a grooved ground floor, tall windows under gables and bows, and the second floor over them. */
function front(k: Kit, W: Wall, capitals: Stand[], { bays, pilasters = [], heads = (i) => (i % 2 ? 'bow' : 'gable'), ground = GRASS, low = true, doors = false, colour = WHITE, over = [] }: Front) {
  const small = bays.map((s): Opening => ({ s, w: 1.25, y0: Math.max(ground + 1.1, STATE - 2.5), y1: STATE - 0.75, nx: 3, ny: 2, recess: 0.3 }))
  k.front('rusticated', W, GRASS - 1.6, STATE - 0.3, low ? small : [], WHITE)
  k.block(PAINT, W, 0, W.length, STATE - 0.3, STATE, -0.1, 0.12, WHITE)
  const tall = bays.map((s): Opening => ({ s, w: 1.36, y0: STATE + (doors ? 0.15 : 0.62), y1: STATE + 4.35, nx: 3, ny: 6, floor: 1, recess: 0.28 }))
  const upper = [...bays, ...over].map((s): Opening => ({ s, w: 1.36, y0: SECOND + 0.62, y1: SECOND + 3.4, nx: 3, ny: 4, floor: 2, recess: 0.28 }))
  k.front(PAINT, W, STATE, CAPITALS, [...tall, ...upper], colour)
  tall.forEach((each, i) => surround(k, W, each, heads(i)))
  for (const each of upper) surround(k, W, each, 'plain')
  for (const s of pilasters) flatColumn(k, W, s, capitals)
}

/** A flat column on a wall, from its base to its capital. */
function flatColumn(k: Kit, W: Wall, s: number, capitals: Stand[], colour = WHITE) {
  const [foot, top] = [STATE + 0.35, CAPITALS - CAPITAL]
  // the wall in the shade of the shaft, without which nobody can follow it from as far as the lawn
  for (const side of [-1, 1]) k.face(PAINT, W, s + side * 0.49 - 0.09, s + side * 0.49 + 0.09, foot, top, 0.012, EDGE)
  for (const [d, out, tone] of [[0.42, PILASTER - 0.05, GROOVE], [0.33, PILASTER, colour]] as const) k.block(PAINT, W, s - d, s + d, foot, top, -0.05, out, tone, 'bt')
  k.block(PAINT, W, s - 0.52, s + 0.52, STATE, foot, -0.05, PILASTER + 0.1, colour)
  const [u, v] = W.spot(s, PILASTER - 0.36)
  capitals.push({ at: [u, CAPITALS - CAPITAL, v], turn: Math.atan2(W.facing[0], W.facing[1]), size: [0.9, 1, 0.9] })
}

/** The spot so many degrees round a middle, 0 being south and 90 east. */
const round = ([u, v]: Spot, radius: number, turn: number): Spot => [u + Math.sin(turn * RAD) * radius, v + Math.cos(turn * RAD) * radius]
const between = (at: readonly number[]) => at.slice(1).map((s, i) => (s + at[i]) / 2)

function walls(k: Kit, capitals: Stand[]) {
  const edge = Math.sqrt(BOW.radius ** 2 - (SOUTH - BOW.middle[1]) ** 2)
  const [near, far] = [wall([EAST, SOUTH], [edge, SOUTH]), wall([-edge, SOUTH], [WEST, SOUTH])]
  // the bay beside the bow stands under the portico, and the four beyond it in the open
  const all = [6.95, ...BAYS]
  const posts = [8.75, ...between(BAYS), 25.55]
  front(k, near, capitals, { bays: all.map((u) => EAST - u).reverse(), pilasters: posts.map((u) => EAST - u), heads: (i) => (i % 2 ? 'bow' : 'gable') })
  front(k, far, capitals, { bays: all.map((u) => u - edge), pilasters: posts.map((u) => u - edge), heads: (i) => (i % 2 ? 'gable' : 'bow') })

  // the bow: three tall windows that open on the porch, with narrow walls between
  const rim = Math.asin(edge / BOW.radius) / RAD
  const turns = [rim, 65, 53, 29.5, 20.5, 11.8]
  const ring = [...turns, ...turns.map((turn) => -turn).reverse()].map((turn): Spot => round(BOW.middle, BOW.radius, turn))
  for (let i = 0; i + 1 < ring.length; i++) {
    const W = wall(ring[i], ring[i + 1])
    const glazed = [2, 5, 8].includes(i)
    front(k, W, capitals, { bays: glazed ? [W.length / 2] : [], heads: () => (i === 5 ? 'bow' : 'gable'), low: false, doors: true, colour: BEHIND })
  }
  for (const turn of [-64, -20.5, 20.5, 64]) {
    const W = wall(round(BOW.middle, BOW.radius, turn + 6), round(BOW.middle, BOW.radius, turn - 6))
    flatColumn(k, W, W.length / 2, capitals, BEHIND)
  }

  const north = [-23.2, -19.1, -15, -10.9, -4.9, 0, 4.9, 10.9, 15, 19.1, 23.2]
  // within the porch the wall is darker, or nobody could tell the columns from it: under a roof, and with the sun always behind the house, it is
  for (const [a, b, colour] of [[WEST, -IN_PORCH, WHITE], [-IN_PORCH, IN_PORCH, IN_SHADE], [IN_PORCH, EAST, WHITE]] as const) {
    const within = (u: number) => u > a && u < b
    const W = wall([a, NORTH], [b, NORTH])
    front(k, W, capitals, {
      bays: north.filter((u) => u !== 0 && within(u)).map((u) => u - a), pilasters: [...between(north.slice(0, 4)), ...between(north.slice(7)), -25.55, 25.55].filter(within).map((u) => u - a),
      heads: (i) => ((i + (a === WEST ? 0 : a < 0 ? 4 : 6)) % 2 ? 'bow' : 'gable'), ground: DRIVE, low: false, over: within(0) ? [-a] : [], colour,
    })
  }
  for (const [a, b] of [[[EAST, NORTH], [EAST, SOUTH]], [[WEST, SOUTH], [WEST, NORTH]]] as [Spot, Spot][]) {
    const W = wall(a, b)
    const bays = [2.6, 7.9, 13.25, 18.6, 23.9]
    front(k, W, capitals, { bays, pilasters: [0.55, ...between(bays), W.length - 0.55], ground: GRASS + 1 })
  }
}

/** How far the wall under the north porch reaches to either side, and the colours of it and of the ceiling, where no sun ever comes. */
const [IN_PORCH, IN_SHADE, CEILING] = [8.1, '#989286', '#827c71']
/** The wall behind the columns, which the evening does not reach. */
const BEHIND = '#b9b2a5'

/** The round porch before the south front: its arches, six columns, a balcony behind them, and stairs that wind down on either side. */
function southPortico(k: Kit, capitals: Stand[], fine: boolean) {
  const { middle, columns, radius } = PORCH
  const LEAN = 77 * RAD
  const foot = arc(middle, radius, LEAN, -LEAN, 22)
  for (let i = 0; i + 1 < foot.length; i++) {
    const W = wall(foot[i], foot[i + 1])
    k.face('rusticated', W, 0, W.length, GRASS - 1.6, STATE - 0.32, 0, WHITE)
  }
  for (const turn of [-23, 0, 23]) { // under the porch: two arches, and between them the way in
    const spot = (out: number, aside: number): Spot => {
      const a = turn * RAD
      return [middle[0] + Math.sin(a) * out + Math.cos(a) * aside, middle[1] + Math.cos(a) * out - Math.sin(a) * aside]
    }
    const W = wall(spot(radius * 1.004, 1.6), spot(radius * 1.004, -1.6))
    if (turn) arch(k, W, { s: 1.6, w: 1.75, foot: GRASS - 0.3, spring: GRASS + 1.95 })
    else {
      k.pane(W, 0.75, 2.45, GRASS, GRASS + 2.7, 0.1, { nx: 4, ny: 2, type: GLAZING.sashes, dark: true })
      surround(k, W, { s: 1.6, w: 1.7, y0: GRASS, y1: GRASS + 2.7 }, 'plain', { out: 0.02 })
      // the white awning over the door
      for (let i = 0; i < 6; i++) {
        const at = (n: number): [number, number] => [0.1 + Math.sin(n / 6 * Math.PI / 2) * 1.5, GRASS + 3.5 - (1 - Math.cos(n / 6 * Math.PI / 2)) * 0.95]
        const [[d0, h0], [d1, h1]] = [at(i), at(i + 1)]
        k.quad('canvas', W.at(3, h1, d1), W.at(0.2, h1, d1), W.at(0.2, h0, d0), W.at(3, h0, d0), '#f6f3ea')
      }
    }
  }
  const floor = arc(middle, radius + 0.12, LEAN, -LEAN, 30)
  k.sweep(PAINT, floor, [[-0.12, STATE - 0.34], [0.08, STATE - 0.3], [0.14, STATE - 0.06], [0.02, STATE]], WHITE, false)
  k.cap('paving', floor, STATE, SHADE)

  const at = (turn: number, r = columns): Spot => round(middle, r, turn)
  const stand = [-66, -39.5, -13.2, 13.2, 39.5, 66]
  for (const turn of stand) {
    const [u, v] = at(turn)
    k.box(PAINT, [u - 0.8, STATE, v - 0.8], [u + 0.8, STATE + 0.92, v + 0.8], WHITE)
    column(k, PAINT, [u, v], STATE + 0.92, CAPITALS - CAPITAL, 0.52, WHITE, fine ? 22 : 11)
    capitals.push({ at: [u, CAPITALS - CAPITAL, v], turn: turn * RAD, size: [1.04, 1, 1.04] })
  }
  for (let i = 0; i + 1 < stand.length; i++) rail(k, arc(middle, columns + 0.3, (stand[i + 1] - 5.4) * RAD, (stand[i] + 5.4) * RAD, 6), STATE, 0.95)

  // the balcony of the second floor
  const deck = arc(middle, columns - 0.62, 72 * RAD, -72 * RAD, 30)
  k.sweep(PAINT, deck, [[-0.1, SECOND - 0.42], [0.04, SECOND - 0.42], [0.04, SECOND - 0.06], [-0.02, SECOND]], '#c9c4ba', false)
  k.cap('paving', deck, SECOND, SHADE)
  soffit(k, PAINT, deck, SECOND - 0.42, WHITE)
  rail(k, arc(middle, columns - 0.74, 72 * RAD, -72 * RAD, 30), SECOND, 1.02)

  // what the columns carry, and the ceiling behind it
  const beam = arc(middle, columns + 0.46, 79 * RAD, -79 * RAD, 40)
  entablature(k, beam, CAPITALS, CORNICE - CAPITALS)
  k.sweep(PAINT, [...arc(middle, columns - 0.46, 79 * RAD, -79 * RAD, 30)].reverse(), [[0, CAPITALS], [0, CAPITALS + 0.6]], WHITE, false)
  soffit(k, PAINT, arc(middle, columns + 0.46, 82 * RAD, -82 * RAD, 30), CAPITALS + 0.02, '#c9c2b5')
  k.cap('seamed', beam, CORNICE + 0.05, '#8d8f90')

  for (const side of [1, -1]) {
    const [from, to] = [side * 82 * RAD, side * 33 * RAD]
    winding(k, middle, radius + 0.15, radius + 2.15, from, to, STATE, GRASS, { finish: PAINT, steps: fine ? 24 : 12 })
    const line = arc(middle, radius + 2.05, from, to, 16)
    rail(k, line, (i) => STATE - (STATE - GRASS) * (i + 0.6) / 17, 0.95, IRON)
  }
}

/** Four columns before the north door, three deep, under a gable. */
function northPortico(k: Kit, capitals: Stand[], fine: boolean) {
  const [half, out] = [8.1, -30]
  k.box('rusticated', [-half - 0.3, GRASS, out - 0.3], [half + 0.3, STATE - 0.02, NORTH], WHITE)
  k.cap('slabs', [[-half - 0.3, out - 0.3], [half + 0.3, out - 0.3], [half + 0.3, NORTH], [-half - 0.3, NORTH]], STATE, STONE)
  flight(k, 'slabs', -half - 0.3, half + 0.3, out - 0.3, STATE, DRIVE - 0.1, { way: -1, colour: STONE })
  const spots: Spot[] = [-7.4, -2.5, 2.5, 7.4].map((u): Spot => [u, out + 0.9])
  for (const u of [-7.4, 7.4]) spots.push([u, out + 5.4], [u, out + 9.9])
  for (const [u, v] of spots) {
    column(k, PAINT, [u, v], STATE + 0.05, CAPITALS - CAPITAL, 0.55, WHITE, fine ? 20 : 10)
    capitals.push({ at: [u, CAPITALS - CAPITAL, v], size: [1.1, 1, 1.1] })
  }
  const path: Spot[] = [[-half, NORTH], [-half, out + 0.3], [half, out + 0.3], [half, NORTH]]
  entablature(k, path, CAPITALS, CORNICE - CAPITALS)
  soffit(k, PAINT, [[-half, NORTH], [half, NORTH], [half, out + 0.3], [-half, out + 0.3]], CAPITALS + 0.02, CEILING)
  const [peak, e, v0] = [CORNICE + 3.35, half + 0.75, out - 0.45]
  k.tri(PAINT, [half, CORNICE, out + 0.3], [-half, CORNICE, out + 0.3], [0, peak - 0.4, out + 0.3], WHITE)
  for (const side of [-1, 1]) {
    const slope = (d: number, y0: number, y1: number, v: number) => {
      const [low, high]: [number, number][] = [[side * (e + d), 0], [0, 1]]
      const [a, b] = side > 0 ? [low, high] : [high, low]
      const y = (t: number, up: number) => CORNICE + (peak - CORNICE) * t + up
      k.quad(PAINT, [a[0], y(a[1], y0), v], [b[0], y(b[1], y0), v], [b[0], y(b[1], y1), v], [a[0], y(a[1], y1), v], WHITE)
    }
    slope(0, -0.05, 0.38, v0)
    slope(-0.2, -0.38, -0.05, v0 + 0.32)
    const [low, top] = [[side * e, CORNICE + 0.38], [0, peak + 0.38]]
    const roof = [[low[0], low[1], v0], [top[0], top[1], v0], [top[0], top[1], NORTH + 6], [low[0], low[1], NORTH + 6]] as const
    if (side > 0) k.quad('seamed', roof[3], roof[0], roof[1], roof[2], '#a9a9a6')
    else k.quad('seamed', roof[0], roof[3], roof[2], roof[1], '#a9a9a6')
    // under the eaves of the gable
    if (side > 0) k.quad(PAINT, [low[0], CORNICE, v0], [low[0], CORNICE, out + 0.3], [0, peak - 0.05, out + 0.3], [0, peak - 0.05, v0], '#bdb6a9')
    else k.quad(PAINT, [low[0], CORNICE, out + 0.3], [low[0], CORNICE, v0], [0, peak - 0.05, v0], [0, peak - 0.05, out + 0.3], '#bdb6a9')
  }
  // the door, with a half round light over it, and the great lantern
  const W = wall([-3, NORTH], [3, NORTH])
  const [foot, head] = [STATE + 0.05, STATE + 2.95]
  arch(k, W, { s: 3, w: 3.5, foot, spring: head, deep: '#efeadf' })
  for (const s of [1.4, 4.6]) k.block(PAINT, W, s - 0.17, s + 0.17, foot, head, 0, 0.16, WHITE) // flat columns, and what they carry
  k.block(PAINT, W, 1.1, 4.9, head, head + 0.24, 0, 0.2, WHITE)
  for (const s of [1.86, 4.14]) k.pane(W, s - 0.2, s + 0.2, foot + 0.75, head - 0.15, 0.06, { nx: 1, ny: 4 }) // sidelights
  for (const s of [2.18, 3.82]) k.block(PAINT, W, s - 0.06, s + 0.06, foot, head, 0, 0.12, WHITE)
  for (const s of [2.63, 3.37]) { // the door, in two leaves of three panels
    k.block(PAINT, W, s - 0.36, s + 0.36, foot, head - 0.06, 0, 0.06, '#e9e5da')
    for (const [low, high] of [[0.25, 0.85], [1, 1.75], [1.9, 2.65]]) k.face(PAINT, W, s - 0.24, s + 0.24, foot + low, foot + high, 0.07, '#cfc9bc')
  }
  k.block('gilt', W, 3.05, 3.1, foot + 1.3, foot + 1.5, 0.06, 0.12, '#b8934a')
  // the half round light over it, like a fan
  const N = 8
  for (let i = 0; i < N; i++) {
    const at = (t: number, by: number) => W.at(3 - Math.cos(t) * by, head + 0.24 + Math.sin(t) * by, 0.05)
    const [t0, t1] = [(i + 0.08) / N * Math.PI, (i + 0.92) / N * Math.PI]
    k.quad('fanlight', at(t0, 0.3), at(t0, 1.42), at(t1, 1.42), at(t1, 0.3), '#ffd9a0')
  }
  // carved over it: an arch of oak leaves with a rose at its crown, and a garland on either side
  const crown = k.fine ? 25 : 13
  for (let i = 0; i <= crown; i++) {
    const t = (0.06 + 0.88 * i / crown) * Math.PI
    const [u, v] = W.spot(3 - Math.cos(t) * 2.3, 0.05)
    const [y, r] = [head + 0.24 + Math.sin(t) * 2.06, i === (crown - 1) / 2 + 1 ? 0.28 : 0.19]
    k.lathe(PAINT, u, v, [[0, y - r], [r, y], [0, y + r]], '#f3efe5', k.fine ? 6 : 4)
  }
  garland(k, W, 1.5, 2.9, head + 3.05, 0.42)
  garland(k, W, 3.1, 4.5, head + 3.05, 0.42)
}

/** A garland of carved leaves and roses that hangs from one point of a wall to another, with a drop at either end. */
function garland(k: Kit, W: Wall, s0: number, s1: number, y: number, sag: number) {
  const n = k.fine ? 15 : 9
  const bud = (s: number, h: number, r: number) => {
    const [u, v] = W.spot(s, 0.05)
    k.lathe(PAINT, u, v, [[0, h - r], [r * 0.95, h - r * 0.3], [r * 0.8, h + r * 0.45], [0, h + r]], '#f3efe5', k.fine ? 6 : 4)
  }
  for (let i = 0; i <= n; i++) {
    const t = i / n
    bud(s0 + (s1 - s0) * t, y - sag * (1 - (t * 2 - 1) ** 2), (s1 - s0) / n * (0.75 + 0.4 * (1 - (t * 2 - 1) ** 2)))
  }
  for (const s of [s0, s1]) for (let i = 0; i < 4; i++) bud(s, y - 0.06 - i * 0.2, 0.15 - i * 0.02)
}

/** The great lantern under the north porch: glass in a bronze frame, on a thin chain. */
function lantern(k: Kit, u: number, v: number) {
  const [low, high, r] = [STATE + 4.3, STATE + 6.1, 0.52]
  k.lathe('fanlight', u, v, [[r * 0.8, low], [r, high]], '#ffdca6', 6)
  k.lathe('iron', u, v, [[0.02, low - 0.3], [r * 0.5, low - 0.16], [r * 0.9, low - 0.02], [r * 0.9, low + 0.08]], BRONZE, 6)
  k.lathe('iron', u, v, [[r * 1.12, high - 0.06], [r * 1.14, high + 0.08], [r * 0.6, high + 0.4], [0.14, high + 0.75], [0.02, high + 0.8]], BRONZE, 6)
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2
    const [x, z] = [Math.sin(a), Math.cos(a)]
    k.quad('iron', [u + x * r * 0.86 + z * 0.04, low, v + z * r * 0.86 - x * 0.04], [u + x * r * 0.86 - z * 0.04, low, v + z * r * 0.86 + x * 0.04], [u + x * r * 1.04 - z * 0.04, high, v + z * r * 1.04 + x * 0.04], [u + x * r * 1.04 + z * 0.04, high, v + z * r * 1.04 - x * 0.04], BRONZE)
  }
  k.lathe('iron', u, v, [[0.025, high + 0.7], [0.025, CAPITALS]], BRONZE, 3)
}

/** Everything above the cornice: the balustrade, the third floor set back behind it, the round room over the portico, chimneys and the flag's pole. */
function roof(k: Kit) {
  const outline: Spot[] = [[EAST, NORTH], [EAST, SOUTH], [WEST, SOUTH], [WEST, NORTH]]
  /** Short piers of solid stone, and between them long openings of turned balusters. Each piece is a line, which may bend. */
  const balustrade = (pieces: readonly (readonly Spot[])[]) => {
    const y = CORNICE + 0.5
    pieces.forEach((line, i) => {
      k.sweep(PAINT, line, [[-0.05, CORNICE], [-0.05, CORNICE + 0.55]], WHITE, false)
      k.parapet(line, y, { style: i % 2 ? 'turned' : null, h: RAIL - y, colour: WHITE, finish: PAINT, piers: !(i % 2), inward: 0.1 })
    })
  }
  /** Where piers and openings meet along a side, which begins and ends with a pier: an opening is `PIERCED` times as long. */
  const PIERCED = 4.6
  const parts = (n: number) => Array.from({ length: n }, (_, i) => [0, 1].map((end) => (Math.ceil((i + end) / 2) + Math.floor((i + end) / 2) * PIERCED) / (Math.ceil(n / 2) + Math.floor(n / 2) * PIERCED)) as [number, number])
  const run = (a: Spot, b: Spot, n: number) => parts(n).map((ends) => ends.map((t): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]))
  const { middle, columns } = PORCH
  const edge = Math.sqrt((columns + 0.3) ** 2 - (SOUTH - middle[1]) ** 2)
  balustrade(run([EAST, SOUTH], [edge, SOUTH], 9))
  const turn = Math.acos((SOUTH - middle[1]) / (columns + 0.3))
  balustrade(parts(11).map(([from, to], i) => arc(middle, columns + 0.3, turn * (1 - 2 * from), turn * (1 - 2 * to), i % 2 ? 6 : 1)))
  balustrade(run([-edge, SOUTH], [WEST, SOUTH], 9))
  balustrade(run([WEST, SOUTH], [WEST, NORTH], 11))
  balustrade(run([WEST, NORTH], [-8.4, NORTH], 9))
  balustrade(run([8.4, NORTH], [EAST, NORTH], 9))
  balustrade(run([EAST, NORTH], [EAST, SOUTH], 11))
  k.cap('seamed', outline, CORNICE + 0.06, '#8d8f90')

  const inner = offset(outline, -2.7)
  inner.forEach((a, i) => {
    const W = wall(a, inner[(i + 1) % 4])
    const n = Math.round(W.length / 3.6)
    k.front(PAINT, W, CORNICE, ROOF - 0.7, Array.from({ length: n }, (_, j) => ({ s: (j + 0.5) * W.length / n, w: 1.1, y0: CORNICE + 0.7, y1: CORNICE + 2, nx: 2, ny: 2, floor: 3 })), WHITE)
  })
  k.sweep(PAINT, inner, [[0, ROOF - 0.7], [0.5, ROOF - 0.6], [0.5, ROOF - 0.42], [-3.4, ROOF + 0.35]], '#9b9a96')
  k.cap('seamed', offset(inner, -3.4), ROOF + 0.35, '#85878a')

  const sunRoom = arc([0, 5.6], 5.6, 100 * RAD, -100 * RAD, 8) // the sun room over the portico
  sunRoom.slice(1).forEach((b, i) => {
    const W = wall(sunRoom[i], b)
    k.front(PAINT, W, CORNICE, ROOF - 0.35, [{ s: W.length / 2, w: W.length - 0.5, y0: CORNICE + 1.1, y1: ROOF - 0.5, nx: 3, ny: 1, type: GLAZING.modern, floor: 3, sill: false }], WHITE)
  })
  k.sweep('seamed', sunRoom, [[0, ROOF - 0.35], [0.7, ROOF - 0.2], [0.7, ROOF + 0.02], [-2.4, ROOF + 0.75]], '#6f7073', false)
  k.cap('seamed', offset(sunRoom, -2.4, false), ROOF + 0.75, '#6f7073')

  for (const u of [-12.7, -5.6, 5.6, 12.7]) for (const v of [-8.6, 1.2]) {
    const top = ROOF + 2.4
    k.box(PAINT, [u - 0.75, ROOF - 0.6, v - 0.5], [u + 0.75, top, v + 0.5], WHITE)
    k.box(PAINT, [u - 0.92, top - 0.35, v - 0.67], [u + 0.92, top - 0.12, v + 0.67], WHITE, '')
    for (const d of [-0.36, 0.36]) k.lathe(PAINT, u + d, v, [[0.2, top], [0.24, top + 0.4], [0.16, top + 0.5], [0, top + 0.5]], '#c9c2b4', 7)
  }
  k.lathe(PAINT, 0, -4, [[0.5, ROOF], [0.42, ROOF + 0.7], [0.13, ROOF + 0.8], [0.11, ROOF + 6], [0.06, ROOF + 11.6], [0, ROOF + 11.7]], WHITE, 8)
  k.lathe('gilt', 0, -4, [[0, ROOF + 11.6], [0.16, ROOF + 11.78], [0, ROOF + 11.95]], '#d6ab4e', 8)
}

/** What is left of a flat column's head far off: its two scrolls as one block, and the slab on them. */
const block = () => shapeFrom((k) => {
  k.box(PAINT, [-0.66, 0.1, -0.1], [0.66, 0.52, 0.62], WHITE, '')
  k.box(PAINT, [-0.64, 0.58, -0.1], [0.64, 0.72, 0.64], WHITE, '')
})[0].shape

/** The house, without its wings. */
export function house({ k, to, detail, lamps }: Work) {
  const [capitals, flat]: Stand[][] = [[], []]
  k.group = 'own house'
  k.trim = { finish: PAINT, colour: WHITE, reveal: '#e4dfd3' }
  walls(k, flat)
  const frieze: Spot[] = [[EAST, NORTH], [EAST, SOUTH], [WEST, SOUTH], [WEST, NORTH]]
  entablature(k, frieze, CAPITALS, CORNICE - CAPITALS, { closed: true, blocks: 0.62 })
  k.group = 'own porticoes'
  southPortico(k, capitals, detail.mouldings)
  northPortico(k, capitals, detail.mouldings)
  k.group = 'own roof'
  roof(k)
  for (const [name, stands] of [['capitals', capitals], ['flat capitals', flat]] as const) {
    // on the smallest screens a flat column's head is a block a few dots high
    to.crowd(to.shape(name, () => (stands === flat && !detail.shadows ? block() : ionic(WHITE, detail.mouldings ? 8 : 6, stands === flat))), stands.map((each) => ({ ...each, colour: new Color('#ffffff') })), { name: `own ${name}`, frame: 'building', finish: PAINT, casts: detail.mouldings, receives: true })
  }
  // iron lanterns on the wall of the porch, on either side of the door
  for (const u of [-1.95, 1.95]) {
    const v = PORCH.middle[1] + Math.sqrt((PORCH.radius + 0.55) ** 2 - u * u)
    k.lathe('iron', u, v, [[0.2, GRASS + 2.95], [0.22, GRASS + 3], [0.05, GRASS + 3.25], [0.03, GRASS + 3.6]], IRON, 6)
    lamps.push({ u, y: GRASS + 2.7, v, round: false })
  }
  lantern(k, 0, NORTH - 6)
}

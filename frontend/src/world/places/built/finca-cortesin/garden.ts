import type { Spot } from '../../kit/building/Faces'
import { alongLine } from '../../kit/land/rows'
import type { Stand } from '../../kit/parts'
import type { Kind } from '../../kit/plants/kinds'
import { NATURE } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import { shapeOf, type Shape, values } from '../../kit/shape'
import { Color } from 'three'
import { flat, oval } from '../curves'
import type { Work } from '../kind'
import { guests } from './guests'
import { BEDS, BLACK, GREEN, LONE, LONG_HOUSE, NARROW, POOL, POOL_HOUSE, POOLSIDE, ROSE_WALK, SOUTH_POOL, STAIRS, TABLE, TERRACE, TERRACE_EDGE, WING } from './measures'
import { LIME } from './parts'
import { agave, bougainvillea, clipped, datePalm, fanPalm, garland, type Grade, lavender, olive, orange, plumbago, rose, vine } from './plants'
import { many } from './pool'
import { chair } from './wings'

const SHAPES = { agave, bougainvillea, clipped, datePalm, fanPalm, garland, lavender, olive, orange, plumbago, rose, vine } satisfies Record<string, (grade: Grade, sort?: number) => Shape>
type Own = keyof typeof SHAPES
interface Set { at: Spot; y?: number; size?: number | readonly [number, number, number]; turn?: number; tint?: number; /** Which of its three sorts, for palms. */ sort?: 0 | 1 | 2 }

/** Sets down what grows here alone: finely where it is `near`, finest `close` by, and from a few sprays elsewhere. Small screens get it finely only where it stands right `before` the lens. */
function put({ to, at, whole, random, detail }: Work, kind: Own, spots: readonly Set[], where: 'close' | 'before' | 'near' | 'far' = 'near') {
  const grade: Grade = where === 'far' ? 0 : whole ? (where === 'close' ? 3 : 2) : where === 'before' ? 1 : detail.shadows ? 1 : 0
  const stands = spots.map(({ at: [u, v], y = at(u, v) - 0.03, size = 1, turn = random() * 6.3, tint = 0.86 + random() * 0.28 }): Stand => ({ at: [u, y, v], turn, size, colour: new Color(tint, tint, tint) }))
  for (const sort of [0, 1, 2]) {
    const those = stands.filter((_, i) => (spots[i].sort ?? 0) === sort)
    if (those.length) to.crowd(to.shape(`finca ${kind} ${grade} ${sort}`, () => SHAPES[kind](grade, sort)), those, { name: `own ${kind}${grade}`, frame: 'building', finish: 'leaves', casts: true, receives: true })
  }
}

/** An earthen pot, and a clipped ball of box in it. */
function pots(work: Work, spots: readonly { at: Spot; y: number; size?: number }[]) {
  many(work, 'pots', (k) => k.lathe('canvas', 0, 0, [[0.26, 0], [0.38, 0.35], [0.42, 0.58], [0.47, 0.6], [0.47, 0.7], [0.38, 0.7], [0.36, 0.6], [0, 0.6]], '#b5835c', work.whole ? 14 : 7), spots.map(({ at: [u, v], y, size = 1 }) => ({ at: [u, y, v], size })))
  put(work, 'clipped', spots.map(({ at, y, size = 1 }) => ({ at, y: y + 0.55 * size, size: 0.5 * size })))
}

function courts(work: Work) {
  const { k, to, whole, random } = work
  // the great court: orange trees in a grid, box hedges, and a basin with one low jet
  const trees = [-5.3, -2.75, 2.75, 5.3].flatMap((u) => [-6.1, 0, 6.1].map((v): Spot => [u, v]))
  {
    const set = trees.map((at, i): Set => ({ at, y: TERRACE + 0.02, turn: work.detail.shadows ? i * 2.1 : 0, size: 0.92 + random() * 0.14 }))
    const close = ({ at: [u, v] }: Set) => u < 0 && v > 5
    put(work, 'orange', set.filter(close), 'close')
    put(work, 'orange', set.filter((each) => !close(each)))
  }
  k.group = 'own court garden'
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const [a, b, c, d] = [u * 1.9, v * 2.2, u * 6.6, v * 7.6]
    alongLine(k, 'hedge', [a, b, c, b, c, d, a, d, a, b], () => TERRACE, { high: 0.45, thick: 0.45, colour: '#769a4c', step: 2 })
    k.cap('turf', [[Math.min(a, c), Math.min(b, d)], [Math.max(a, c), Math.min(b, d)], [Math.max(a, c), Math.max(b, d)], [Math.min(a, c), Math.max(b, d)]], TERRACE + 0.06, '#93aa5c')
  }
  const sides = whole ? 28 : 14
  k.lathe('ashlar', 0, 0, [[1.55, TERRACE], [1.55, 0.36], [1.62, 0.4], [1.62, 0.52], [1.3, 0.52], [1.3, 0.2]], '#cdbfa4', sides)
  k.lathe('ashlar', 0, 0, [[0.16, 0.2], [0.12, 0.7], [0.4, 0.86], [0.42, 0.92], [0, 0.86]], '#cdbfa4', 12)
  const disc = Array.from({ length: sides }, (_, i) => [0, i + 1, i].flatMap((n, j) => { const a = n / sides * Math.PI * 2; return j ? [Math.sin(j === 1 ? (i + 1) / sides * Math.PI * 2 : a) * 1.31, 0.42, Math.cos(j === 1 ? (i + 1) / sides * Math.PI * 2 : a) * 1.31] : [0, 0.42, 0] })).flat()
  const facing = disc.slice()
  for (let i = 0; i < disc.length; i += 9) facing.splice(i + 3, 6, ...disc.slice(i + 6, i + 9), ...disc.slice(i + 3, i + 6)) // face up
  to.add(shapeOf({ position: values(facing, 3), normal: values(facing.map((__, i) => (i % 3 === 1 ? 1 : 0)), 3) }), { name: 'own basin water', frame: 'building', finish: 'pond' })
  const [points, across]: number[][] = [[], []]
  for (const turn of [0.3, 1.35, 2.4]) for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
    points.push(Math.cos(turn) * s * 0.16, 0.9 + t * 0.75, Math.sin(turn) * s * 0.16)
    across.push(s, t)
  }
  to.add(shapeOf({ position: values(points, 3), across: values(across, 2) }), { name: 'own basin jet', frame: 'building', finish: 'jet' })
  if (whole) {
    pots(work, [[-7, -8], [7, -8], [7, 8]].map(([u, v]): { at: Spot; y: number; size: number } => ({ at: [u, v], y: TERRACE, size: 0.9 })))
    // a trolley in the walk, with one cake on it: room 12 needs it by four
    many(work, 'trolley', (c) => {
      for (const y of [0.25, 0.8]) c.box('gilt', [-0.45, y, -0.27], [0.45, y + 0.04, 0.27], '#c9a25a', '')
      for (const u of [-0.42, 0.42]) for (const v of [-0.24, 0.24]) c.lathe('gilt', u, v, [[0.05, 0], [0.05, 0.1], [0.018, 0.12], [0.018, 1]], '#c9a25a', 6)
      c.lathe(LIME, 0, 0, [[0.04, 0.84], [0.04, 0.93], [0.24, 0.95], [0.24, 0.97], [0, 0.97]], '#efeae0', 16)
      c.lathe('canvas', 0, 0, [[0.18, 0.97], [0.185, 1.11], [0.16, 1.13], [0, 1.13]], '#f4e6d2', 16)
      c.lathe('canvas', 0, 0, [[0.188, 1.02], [0.192, 1.035], [0.188, 1.05]], '#d98a9a', 16)
      for (let i = 0; i < 7; i++) c.lathe('canvas', Math.sin(i * 0.9) * 0.12, Math.cos(i * 0.9) * 0.12, [[0, 1.12], [0.022, 1.14], [0, 1.17]], '#b8202e', 6)
    }, [{ at: [-6.25, TERRACE + 0.03, 7.75], turn: 0.35 }])
  }
  // the narrow court: a channel between palms, and bougainvillea down two walls
  const [u0, u1] = NARROW.u
  const middle = (u0 + u1) / 2
  k.group = 'own court garden'
  k.box('ashlar', [middle - 0.5, TERRACE, -7.2], [middle + 0.5, 0.16, 7.2], '#cdbfa4')
  k.cap('canvas', [[middle - 0.3, -7], [middle + 0.3, -7], [middle + 0.3, 7], [middle - 0.3, 7]], 0.17, '#1f3a3e')
  if (!whole) return
  work.plant('date', [-6, 0, 6].map((v) => ({ at: [middle + 1.2, v], high: 6.4 + random(), wide: 1.7, y: TERRACE })), 1)
  put(work, 'bougainvillea', [-8, -7, 3, 4].flatMap((v, i) => [0, 1, 2, 3].map((n): Set => ({ at: [i % 2 ? u0 + 0.35 : u1 - 0.35, v + n * 0.35], y: n * 1.5, size: [0.6, 0.95, 1], turn: 0 }))), 'far')
}

/** Climbers down the bank and over the walls of the stairs, lavender, agaves and clipped balls below the terrace. */
function bank(work: Work) {
  const { whole, random } = work
  const E = TERRACE_EDGE
  const { middle, half } = STAIRS
  const share = whole ? 1 : 0.45
  const climbers: Record<'bougainvillea' | 'plumbago' | 'lavender' | 'agave' | 'clipped' | 'rose', Set[]> = { bougainvillea: [], plumbago: [], lavender: [], agave: [], clipped: [], rose: [] }
  for (const side of [-1, 1]) {
    const edge = middle + side * (half + 0.9)
    for (let i = 0; i < 9 * share; i++) { // over the stair walls
      const t = i / (9 * share - 1)
      climbers[i % 3 === 2 ? 'bougainvillea' : 'plumbago'].push({ at: [E + 0.9 + t * 7, edge + side * (0.3 + random() * 0.5)], size: [1.1, 1 + random() * 0.35, 0.95] })
    }
    for (let i = 0; i < 20 * share; i++) { // and along the foot of the terrace wall
      const v = edge + side * (1.6 + i * 1.08 / share)
      if (v < -29 || v > 30) continue
      const sort = random()
      climbers[sort < 0.34 ? 'bougainvillea' : sort < 0.62 ? 'plumbago' : sort < 0.8 ? 'rose' : 'clipped'].push({ at: [E + 0.9 + random() * 0.5, v], size: sort < 0.62 ? [1, 0.9 + random() * 0.5, 1] : sort < 0.8 ? 1.3 : 0.55 + random() * 0.2 })
    }
    for (let i = 0; i < 90 * share; i++) {
      const [u, v] = [E + 2.6 + random() * 4.6, edge + side * (1 + random() * 20)]
      if (v < -28 || v > 19.5) continue
      climbers[random() < 0.14 ? 'agave' : 'lavender'].push({ at: [u, v], size: 0.95 + random() * 0.45 })
    }
  }
  // and here and there on the long wing
  const wing = [[39.5, 76], [22.4, 76.6], [-11, 78.6], [-28, 72.4], [-45, 76], [-61.8, 69.4]].map(([u, v], i): Set => ({ at: [u, v], size: [1, 1.5 + (i % 3) * 0.5, 0.9] }))
  if (whole || work.detail.shadows) put(work, 'bougainvillea', wing, 'far')
  // and up the piers between the arches at its end, where one sees it best
  const ground = work.at(WING.west + 58, 78)
  if (whole) for (const [u, tall] of [[33.3, 5], [27.9, 3], [-16.7, 5], [-22.2, 3]]) put(work, u < 0 ? 'plumbago' : 'bougainvillea', Array.from({ length: tall }, (_, i): Set => ({ at: [u + (i % 2) * 0.3, 74.25], y: ground - 0.5 + i * 0.85, size: [0.78 - i * 0.07, 0.95, 0.45], turn: 0 })))
  // and up the blind end of the pool house
  for (const [i, v] of [-41.6, -40.4, -35.6, -33.6].entries()) {
    const [P, kind] = [POOL_HOUSE.u[1], i % 2 ? 'plumbago' : 'bougainvillea'] as const
    climbers[kind].push({ at: [P + 0.7, v], size: [0.9, 1.05, 1] })
    if (i % 3 === 0) climbers[kind].push({ at: [P + 0.35, v + 0.3], y: POOLSIDE + 1, size: [0.5, 1, 0.9], turn: 0 })
  }
  put(work, 'bougainvillea', climbers.bougainvillea)
  put(work, 'plumbago', climbers.plumbago)
  put(work, 'lavender', climbers.lavender)
  put(work, 'agave', climbers.agave)
  put(work, 'rose', climbers.rose)
  put(work, 'clipped', climbers.clipped.map((each) => ({ ...each, y: work.at(...each.at) + 0.35 })))
  const y = POOLSIDE + 0.02
  const { u: [u0, u1], v: [v0, v1] } = POOL
  pots(work, [
    { at: [u0 - 1.2, v1 + 2.6], y }, { at: [u1 + 1.2, v1 + 2.6], y }, { at: [u0 - 1.2, v0 - 5], y }, { at: [u1 + 1.2, v0 - 5], y }, { at: [E + 9.3, middle - half - 0.9], y }, { at: [E + 9.3, middle + half + 0.9], y },
    ...[-8.9, -4.95, 10.9, 14.85].map((v): { at: Spot; y: number } => ({ at: [38.1, v - 1.97], y: TERRACE })),
  ])
}

/** White roses on fourteen iron arches, over a path of pale stone that leads down to the south. */
function roseWalk(work: Work) {
  const { k, at, whole, random } = work
  const { u, from, to } = ROSE_WALK
  k.group = 'own rose walk'
  alongLine(k, 'slabs', [u, 19.9, u, to + 3, u - 14, to + 10, 31, SOUTH_POOL.v[0] + 5], at, { high: 0.05, thick: 2.5, colour: '#c3ab84', step: 2, foot: 0.3 })
  const step = (to - from) / 13
  const spots = Array.from({ length: 14 }, (_, i): Spot => [u, from + i * step])
  many(work, 'rose arches', (c) => {
    const N = whole ? 12 : 6
    for (const d of [-0.28, 0.28]) {
      const line: [number, number][] = [[-1.55, -0.2], [-1.55, 1.5], ...Array.from({ length: N - 1 }, (_, i): [number, number] => [-Math.cos((i + 1) / N * Math.PI) * 1.55, 1.5 + Math.sin((i + 1) / N * Math.PI) * 1.5]), [1.55, 1.5], [1.55, -0.2]]
      for (let i = 0; i + 1 < line.length; i++) {
        const [[a, p], [b, q]] = [line[i], line[i + 1]]
        for (const w of [0.025, -0.025]) c.quad('iron', [a, p, d - w], [a, p, d + w], [b, q, d + w], [b, q, d - w], BLACK)
        const long = Math.hypot(b - a, q - p)
        const [x, y] = [-(q - p) / long * 0.025, (b - a) / long * 0.025]
        c.quad('iron', [a - x, p - y, d], [b - x, q - y, d], [b + x, q + y, d], [a + x, p + y, d], BLACK)
      }
    }
    if (whole) for (let i = 0; i <= 8; i++) {
      const a = i / 8 * Math.PI
      const [x, y] = [-Math.cos(a) * 1.55, 1.5 + Math.sin(a) * 1.5]
      c.quad('iron', [x - 0.02, y, -0.28], [x - 0.02, y, 0.28], [x + 0.02, y, 0.28], [x + 0.02, y, -0.28], BLACK)
    }
  }, spots.map(([a, b]) => ({ at: [a, at(a, b), b] })))
  const roses: Set[] = []
  for (const [a, b] of spots) {
    for (const side of [-1, 1]) {
      for (let n = 1; n < (whole ? 4 : 2); n++) roses.push({ at: [a + side * (1.9 + random() * 0.5), b + n * step / (whole ? 4 : 2)], size: 1.05 + random() * 0.3 })
    }
  }
  const arches = spots.map((each, i) => ({ at: each, turn: i % 2 ? Math.PI : 0 }))
  put(work, 'garland', arches.slice(0, 8), 'before')
  put(work, 'garland', arches.slice(8), 'far')
  put(work, 'rose', roses.filter(({ at: [, v] }) => v < 50))
  put(work, 'rose', roses.filter(({ at: [, v] }) => v >= 50), 'far')
}

/** Where no tree may stand: in houses, pools, walks, and the ways that somebody looks. */
function open(u: number, v: number) {
  const inside = (a: number, b: number, c: number, d: number, by = 3) => u > a - by && u < c + by && v > b - by && v < d + by
  if (inside(-60, -32, 54, 47) || inside(-80, 50, 42, 84) || inside(52, -46, 84, 22) || inside(...LONG_HOUSE, 5) || inside(SOUTH_POOL.u[0], SOUTH_POOL.v[0], SOUTH_POOL.u[1], SOUTH_POOL.v[1], 9)) return true
  if (inside(ROSE_WALK.u - 2, 20, ROSE_WALK.u + 2, ROSE_WALK.to + 8)) return true
  if (inside(66, 20, 108, 92, 0)) return true // the lawn from where the arrival is seen
  if (inside(-50, 92, 62, 190, 0)) return true // and that before the south pool
  return v > -95 && v < 30 && u > 84 && u < 215 // the golf
}

const PALMS = 14
function trees(work: Work) {
  const { plant, detail, whole } = work
  const random = chance(1862)
  const [tu, tv] = TABLE
  // four old olives about the table, and one by itself in its ring of gravel beside the pool
  put(work, 'olive', [[tu - 3.6, tv - 4.4, 1.04], [tu + 3.3, tv - 5, 0.95], [tu - 3.4, tv + 4.2, 1], [tu + 3.6, tv + 4.6, 1.08], [...LONE, 1.12]].map(([u, v, size], i): Set => ({ at: [u, v], size, turn: i * 1.3 + 0.4 })), 'before')
  // date palms in short rows: beside the course, behind the pool house, at the far side of the lawn, and by the terrace
  const row = ([u0, v0]: Spot, [u1, v1]: Spot, n: number, high: number): [number, number, number][] => Array.from({ length: n }, (_, i) => [u0 + (u1 - u0) * i / (n - 1) + random() * 1.5, v0 + (v1 - v0) * i / (n - 1) + random() * 1.5, high + random() * 0.2])
  // an avenue that runs on from the pool, tall ones on its near side that throw their shadows over the front, and others by the course
  const palm = ([u, v, high]: readonly [number, number, number], i: number): Set => ({ at: [u, v], sort: ([0, 1, 2] as const)[i % 3], size: high, turn: i * 1.7 + random() })
  const dates = [
    ...[-37, -25, -12.5, -1].flatMap((v, i) => [[85 + random() * 0.8, v, 0.95 + random() * 0.22], [93.4 + random() * 0.8, v + 2, 0.94 + random() * 0.22 - i * 0.01]] as [number, number, number][]),
    ...row([117, 34], [131, 36], 3, 1.02), ...row([52, -50], [70, -51], 2, 0.92),
  ]
  put(work, 'datePalm', dates.map(palm))
  put(work, 'datePalm', ([[54.3, -13.4, 1.02], [54.6, 12.4, 1.06], [52.2, -24.6, 1]] as const).map((each, i): Set => ({ ...palm(each, i), sort: i === 2 ? 0 : 1, turn: i * 2.4 })))
  // cypresses stand in threes, at the corners of the houses
  const three = ([u, v]: Spot, high: number) => [0, 1, 2].map((i) => ({ at: [u + Math.sin(i * 2.1) * 1.5, v + Math.cos(i * 2.1) * 1.3] as Spot, high: high + (i - 1) * 1.3 }))
  const corners: Spot[] = [[47.4, -30.6], [35.8, 35.6], [-20.2, -31.2], [49.6, -73], [-7, -71], [108.5, 42], [44.5, 66]]
  const stand = corners.map((corner, i) => three(corner, 12.6 - i * 0.25))
  const far = (i: number) => i > 2 && i < 6
  plant('cypress', stand.filter((_, i) => !far(i)).flat(), whole || detail.shadows ? 2 : 1)
  plant('cypress', stand.filter((_, i) => far(i)).flat(), 1)
  // fan palms in two rows beside the south pool
  const S = SOUTH_POOL
  put(work, 'fanPalm', [S.v[0] - 5.4, S.v[1] + 5.4].flatMap((v, side) => Array.from({ length: PALMS }, (_, i): Set => ({ at: [S.u[0] - 1 + i * (S.u[1] - S.u[0] + 2) / (PALMS - 1) + (random() - 0.5) * 1.1, v + (random() - 0.5) * 1.2], sort: ([0, 2, 1, 0, 1][(i * 2 + side) % 5]) as 0 | 1 | 2, size: 0.9 + random() * 0.26 })).filter((_, i) => whole || (side ? i % 3 === 1 : i % 2 === 0) || detail.shadows)))
  // the vine on the pergola
  const P = POOL_HOUSE
  put(work, 'vine', Array.from({ length: whole ? 24 : 12 }, (_, i): Set => ({ at: [P.u[0] + 2 + i * (P.u[1] - P.u[0] - 4) / (whole ? 23 : 11), P.v[1] + 1.2 + random() * 2.2], y: POOLSIDE + 2.9 + random() * 0.1, size: [1.5, 1.1 + random() * 0.5, 1.5] })))
  // stone pines and olives along the far side of the course, so that the land does not begin bare behind it
  const belt = Array.from({ length: whole ? 26 : 12 }, (_, i) => ({ at: [64 + i * (whole ? 5.4 : 11.6) + random() * 4, -104 - random() * 26] as Spot, high: 7 + random() * 4.5 }))
  for (const kind of ['umbrella', 'olive'] as const) plant(kind, belt.filter((_, i) => (i % 3 === 1) === (kind === 'olive')).map(({ at: spot, high }) => ({ at: spot, high: kind === 'olive' ? high * 0.55 : high, wide: (kind === 'olive' ? 0.55 : 1) * high * NATURE[kind].wide })), whole ? 1 : 0)
  // two olive groves planted in rows, as everywhere in this country
  const rows = ([u0, v0]: Spot, turn: number, across: number, deep: number) => Array.from({ length: across * deep }, (_, i): Spot => {
    const [a, b] = [(i % across - across / 2) * 8.6 + random() * 1.4, (Math.floor(i / across) - deep / 2) * 8.6 + random() * 1.4]
    return [u0 + a * Math.cos(turn) - b * Math.sin(turn), v0 + a * Math.sin(turn) + b * Math.cos(turn)]
  })
  const share = whole ? 1 : detail.shadows ? 2 : 6
  plant('olive', [...rows([-58, -150], 0.5, 10, 6), ...rows([62, -178], -0.25, 11, 5)].filter((_, i) => i % share === 0).map((spot) => ({ at: spot, high: 3.8 + random() * 1.2, wide: 2.1 + random() * 0.5 })), 0)
  // olives, lemons and pines round about
  const of: Partial<Record<Kind, { at: Spot; high: number; ring: 0 | 1 | 2 }[]>> = {}
  const taken: Spot[] = []
  const most = whole ? 150 : detail.shadows ? 90 : 32
  for (let i = 0; i < 4000 && taken.length < most; i++) {
    const [a, r] = [random() * 6.283, 55 + random() ** 1.3 * 175]
    const [u, v] = [20 + Math.sin(a) * r, 15 + Math.cos(a) * r]
    if (open(u, v) || taken.some(([p, q]) => Math.hypot(p - u, q - v) < 6.5) || Math.hypot(u - GREEN[0], v - GREEN[1]) < 22) continue
    taken.push([u, v])
    const sort = random()
    const kind: Kind = sort < 0.62 ? 'olive' : sort < 0.76 ? 'umbrella' : sort < 0.9 ? 'broad' : 'cypress'
    const high = kind === 'olive' ? 4 + random() * 2 : kind === 'umbrella' ? 7 + random() * 4 : kind === 'broad' ? 5 + random() * 4 : 8 + random() * 5
    ;(of[kind] ??= []).push({ at: [u, v], high, ring: r < 90 ? 2 : r < 150 ? 1 : 0 })
  }
  for (const [kind, list] of Object.entries(of) as [Kind, { at: Spot; high: number; ring: 0 | 1 | 2 }[]][]) for (const ring of [0, 1, 2] as const) {
    plant(kind, list.filter((each) => each.ring === ring).map(({ at: spot, high }) => ({ at: spot, high, wide: high * NATURE[kind].wide * (0.9 + random() * 0.25) })), ring)
  }
}

/** Great flat stones laid in the grass, a step apart, from the lawn to the pool. */
function steppingStones({ k, at }: Work) {
  k.group = 'own stones'
  const random = chance(8)
  const way = (t: number): Spot => [81 - 11.5 * t + 3 * Math.sin(t * Math.PI), 62 - 41 * t]
  for (let i = 0; i <= 50; i++) {
    const [[u, v], [p, q]] = [way(i / 50), way((i + 1) / 50)]
    const long = Math.hypot(p - u, q - v)
    const [a, b] = [(p - u) / long, (q - v) / long]
    const [half, deep, y] = [0.62 + random() * 0.1, 0.3, at(u, v) + 0.05]
    const corner = (x: number, z: number, up = 0) => [u - b * x + a * z, y + up, v + a * x + b * z] as const
    const ring = [corner(half, -deep), corner(half, deep), corner(-half, deep), corner(-half, -deep)]
    k.quad('stucco', ring[3], ring[0], ring[1], ring[2], '#c9b793')
    k.quad('stucco', ring[0], ring[3], ring[2], ring[1], '#c9b793')
    k.quad('stucco', corner(-half, -deep, -0.2), corner(half, -deep, -0.2), ring[0], ring[3], '#a8966f')
  }
}

/** Something near for whoever arrives: a bed of white roses and lavender at the edge of the lawn. */
function foreground(work: Work) {
  const { whole } = work
  const random = chance(77)
  const [roses, lavenders, balls]: Set[][] = [[], [], []]
  for (const [[u, v], wide, deep] of BEDS) for (let i = 0; i < (whole ? 64 : 34) * wide / 6; i++) {
    const [a, r] = [random() * 6.283, Math.sqrt(random())]
    const at: Spot = [u + Math.sin(a) * r * wide, v + Math.cos(a) * r * deep]
    if (r > 0.62) lavenders.push({ at, size: 1 + random() * 0.4 })
    else if (i % 11 === 0) balls.push({ at, size: 0.62, y: work.at(...at) + 0.4 })
    else roses.push({ at, size: 1.1 + random() * 0.45 })
  }
  // agaves and lavender in the grass before the south pool
  const dry: Set[] = []
  for (const [u, v] of [[8, 139], [-9, 142], [27, 136]]) for (let i = 0; i < (whole ? 26 : 12); i++) {
    const [a, r] = [random() * 6.283, Math.sqrt(random())]
    ;(i % 3 ? lavenders : dry).push({ at: [u + Math.sin(a) * r * 4.2, v + Math.cos(a) * r * 1.5], size: 1.1 + random() * 0.5 })
  }
  put(work, 'agave', dry)
  put(work, 'rose', roses, 'before')
  put(work, 'lavender', lavenders, 'before')
  put(work, 'clipped', balls)
}

/** Clipped hedges and a walk of gravel that lead from the lawn along the pool to the avenue, and the ring of stones about the lone olive. */
function hedges(work: Work) {
  const { k, at, whole } = work
  k.group = 'own hedges'
  const look = { high: 0.85, thick: 0.75, colour: '#5f7d38', step: whole ? 5 : 12 }
  for (const [from, to] of [[21.5, 6.5], [2.5, -12], [-16, -27]]) alongLine(k, 'hedge', [POOL.u[1] + 6.3, from, POOL.u[1] + 6.3, to], at, look)
  for (const u of [88, 91]) alongLine(k, 'hedge', [u, -4, u, -40], at, { ...look, high: 0.6, thick: 0.6 })
  alongLine(k, 'hedge', [-76, 86, 41, 86], at, { ...look, high: 0.7, step: whole ? 8 : 24 })
  const steps = whole ? 40 : 18
  alongLine(k, 'ashlar', flat(oval(LONE, 3.6, 3.6, 0, 360, steps)), at, { high: 0.16, thick: 0.28, colour: '#cbbb9c', step: 3, foot: 0.3 })
  put(work, 'lavender', oval(LONE, 3, 3, 20, 350, whole ? 15 : 7).map((spot) => ({ at: spot, size: 0.9 })))
}

/** Breakfast under the arches and before them, and the few who are up: most of them in white. */
function life(work: Work) {
  const { lamps, k, at, whole } = work
  // lanterns under the arches and round the court, still lit from the night
  k.group = 'own lanterns'
  for (const v of [-6.9, 0.98, 4.95, 12.9]) lamps.push({ u: 37.3, v, y: 2.9, round: false })
  for (const v of [-8.85, 3, 14.85]) lamps.push({ u: 34.6, v, y: 3.5, round: false })
  for (const [u, v] of [[-7.3, -10.9], [7.3, -10.9], [-7.3, 10.9], [7.3, 10.9]]) lamps.push({ u, v, y: 2.5, round: false })
  const tables: Spot[] = [[34.9, -8.85], [34.9, -4.9], [34.9, 10.9], [34.9, 14.85], [41.2, -7.4], [41.4, 9.2], [41, 13.6]]
  many(work, 'breakfast', (c) => {
    c.lathe('canvas', 0, 0, [[0.56, 0.1], [0.5, 0.5], [0.46, 0.745], [0, 0.75]], '#eee9df', whole ? 14 : 6)
    if (!whole) return
    for (const way of [-1, 1]) {
      c.lathe('white', way * 0.27, 0.03, [[0.12, 0.752], [0.14, 0.768], [0, 0.762]], '#f4f1ea', 10)
      c.lathe('white', way * 0.24, 0.24, [[0.03, 0.752], [0.042, 0.82], [0, 0.81]], '#f4f1ea', 7)
      c.lathe('gloss', way * 0.16, -0.2, [[0.026, 0.752], [0.032, 0.86], [0, 0.85]], '#f0a33a', 7)
    }
    c.lathe('white', 0, 0.05, [[0.05, 0.752], [0.06, 0.86], [0.035, 0.93], [0, 0.93]], '#e9e4da', 8)
    c.lathe('canvas', 0.02, -0.06, [[0.03, 0.752], [0.05, 0.9], [0.09, 1], [0, 1.03]], '#d6447f', 6)
  }, tables.map(([u, v]) => ({ at: [u, TERRACE + 0.03, v] as const, turn: 0 })))
  const seats = tables.flatMap(([u, v]): Stand[] => [-1, 1].map((way) => ({ at: [u + way * 0.82, TERRACE + 0.03, v], turn: way > 0 ? 0 : Math.PI })))
  many(work, 'terrace chairs', (c) => chair(c as Parameters<typeof chair>[0], 0, 0, 0, 1), seats)
  if (!whole) return
  const [LINEN, COAT, TROUSERS] = ['#efe9dc', '#f2efe8', '#25272d']
  const face = Math.PI / 2
  const [low, pool] = [POOLSIDE, POOLSIDE - 0.07]
  guests(work, [
    // at breakfast, each facing the other, and somebody with a tray
    { at: [40.5, 0.03, -7.4], turn: face, pose: 'sit', top: LINEN, legs: '#d9cdb4' }, { at: [41.95, 0.03, -7.4], turn: -face, pose: 'sit', top: '#9fb7cf', legs: LINEN, hat: '#dcc79a', dress: true },
    { at: [40.25, 0.03, 13.6], turn: face, pose: 'sit', top: '#e7d3c3', legs: '#c9bda4', dress: true }, { at: [35.65, 0.03, -4.9], turn: -face, pose: 'sit', top: LINEN, legs: '#3c4658' },
    { at: [42.4, 0.02, 7.2], turn: 2.6, pose: 'serve', top: COAT, legs: TROUSERS }, { at: [38.6, 0.02, 2.2], turn: 1.3, pose: 'serve', top: COAT, legs: TROUSERS },
    // down the stairs to the water, along it, in it, and beside it
    { at: [47.5, -0.99, 4.6], turn: face, pose: 'stroll', top: '#f3efe6', legs: '#e6dfd0', hat: '#d9c08c' },
    { at: [56.4, low, 17.6], turn: 1.9, pose: 'stroll', top: LINEN, legs: LINEN, dress: true }, { at: [57.3, low, 17.9], turn: 1.9, pose: 'stroll', top: '#7f9cb8', legs: '#e4dcc9' },
    { at: [68.6, pool, 6.2], turn: 3, pose: 'swim', top: '#1f3550', legs: '#1f3550' }, { at: [63.4, pool, -6], turn: 0.5, pose: 'swim', top: '#b23a44', legs: '#b23a44' },
    { at: [76.4, low, 0.6], turn: -face, pose: 'lie', top: LINEN, legs: '#c8b48e', hat: '#e2cf9f' },
    { at: [74.6, low, -19.4], turn: 0.5, pose: 'serve', top: COAT, legs: TROUSERS }, { at: [60.4, low, -28.4], turn: 1.1, pose: 'stand', top: '#c9d6df', legs: '#d8ccb2' }, { at: [61.2, low, -27.9], turn: -2, pose: 'stand', top: '#f0ebe0', legs: '#efe8da', dress: true },
    // the gardener among the roses, and two on the green
    { at: [67.6, at(67.6, 27), 27], turn: -1.3, pose: 'stand', top: '#5f7e5a', legs: '#5d5343', hat: '#cfae6c' },
    { at: [GREEN[0] + 3, at(GREEN[0] + 3, GREEN[1] + 2), GREEN[1] + 2], turn: 2.4, pose: 'stand', top: '#e9e6df', legs: '#bfae8b', hat: '#f0ede6' }, { at: [GREEN[0] + 1, at(GREEN[0] + 1, GREEN[1] + 3.4), GREEN[1] + 3.4], turn: 1.2, pose: 'stroll', top: '#7f9cb8', legs: '#39414f' },
  ])
}

export function garden(work: Work) {
  courts(work)
  bank(work)
  roseWalk(work)
  trees(work)
  foreground(work)
  steppingStones(work)
  hedges(work)
  life(work)
}

import type { Spot } from '../../kit/building/Faces'
import { shapeFrom } from '../../kit/building/classical'
import type { Kit } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { shapeOf, values } from '../../kit/shape'
import { rect } from '../curves'
import type { Work } from '../kind'
import { BLACK, EAST, LOW_POOL, NORTH, PAVING, POOL, POOL_HOUSE, POOLSIDE, SANDSTONE, SET_BACK, SOUTH, SOUTH_POOL, STAIRS, TABLE, TERRACE, TERRACE_EDGE, WHITE } from './measures'
import { LIME, posted, retaining } from './parts'

type Draw = (k: Parameters<Parameters<typeof shapeFrom>[0]>[0]) => void
/** Sets down many of something that is made of several finishes. */
export function many({ to }: Work, name: string, draw: Draw, stands: Stand[], group = 'own furniture') {
  for (const { finish, shape } of shapeFrom(draw)) to.crowd(to.shape(`${name} ${finish}`, () => shape), stands, { name: `${group} ${name} ${finish}`, frame: 'building', finish, casts: finish !== 'railing', receives: true })
}

/** Paving round something, in four pieces. */
function round(k: Kit, finish: string, [u0, v0, u1, v1]: readonly number[], [a, b, c, d]: readonly number[], y: number, colour: string) {
  for (const piece of [[u0, v0, u1, b], [u0, d, u1, v1], [u0, b, a, d], [c, b, u1, d]] as const) if (piece[2] > piece[0] + 0.01 && piece[3] > piece[1] + 0.01) k.cap(finish, rect(...piece), y, colour)
}

/** Still water in a dark basin, flush with a rim of pale stone. */
function basin(work: Work, { u: [u0, u1], v: [v0, v1] }: { u: readonly [number, number]; v: readonly [number, number] }, rim: number, y: number, name: string) {
  const { k, to, detail } = work
  const level = y - 0.07
  round(k, 'slabs', [u0 - rim, v0 - rim, u1 + rim, v1 + rim], [u0, v0, u1, v1], y + 0.02, '#dccdb2')
  round(k, 'gloss', [u0 - 0.2, v0 - 0.2, u1 + 0.2, v1 + 0.2], [u0, v0, u1, v1], y + 0.026, '#8f7d62') // wet, where the water laps
  const ring = rect(u0, v0, u1, v1)
  ring.forEach((a, i) => k.face('slabs', wall(ring[(i + 1) % 4], a), 0, Math.hypot(a[0] - ring[(i + 1) % 4][0], a[1] - ring[(i + 1) % 4][1]), y - 0.5, y + 0.02, 0, '#57635f'))
  const corners = [[u0, v1], [u1, v1], [u1, v0], [u0, v1], [u1, v0], [u0, v0]].flatMap(([u, v]) => [u, level, v])
  to.add(shapeOf({ position: values(corners, 3), normal: values(corners.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3) }), { name: `own ${name} water`, frame: 'building', finish: detail.mirror && name === 'pool' ? 'water' : 'stillPool', receives: false })
}

const lounger: Draw = (k) => {
  // its foot is at v 1, its head at v -1
  for (const u of [-0.3, 0.3]) for (const v of [-0.75, 0.75]) k.box(LIME, [u - 0.03, 0, v - 0.03], [u + 0.03, 0.3, v + 0.03], '#e2dfd8')
  k.box(LIME, [-0.35, 0.28, -0.2], [0.35, 0.33, 1], '#e2dfd8', '')
  k.box('canvas', [-0.32, 0.33, -0.2], [0.32, 0.44, 0.97], '#f0ece3')
  const at = (u: number, along: number, up: number) => [u, 0.33 + along * 0.52 + up * 0.85, -0.2 - along * 0.85 + up * 0.5] as const
  k.quad('canvas', at(-0.32, 0, 0.11), at(0.32, 0, 0.11), at(0.32, 0.95, 0.11), at(-0.32, 0.95, 0.11), '#f0ece3')
  k.quad('canvas', at(0.34, 0, 0), at(-0.34, 0, 0), at(-0.34, 0.97, 0), at(0.34, 0.97, 0), '#dcd6ca')
  for (const u of [-0.32, 0.32]) k.quad('canvas', at(u, 0, 0), at(u, 0, 0.11), at(u, 0.95, 0.11), at(u, 0.95, 0), '#e2dccf')
  k.quad('canvas', at(-0.32, 0.95, 0.11), at(0.32, 0.95, 0.11), at(0.32, 0.95, 0), at(-0.32, 0.95, 0), '#e2dccf')
  k.box('canvas', [-0.2, 0.36 + 0.42, -0.98], [0.2, 0.52 + 0.42, -0.82], '#f4f1ea')
}

/** A day bed under a canopy, its curtains gathered at the posts. */
const dayBed: Draw = (k) => {
  k.box(LIME, [-1, 0, -1], [1, 0.34, 1], '#d9d4ca')
  k.box('canvas', [-0.96, 0.34, -0.96], [0.96, 0.56, 0.96], '#f0ece3')
  for (const u of [-0.55, 0.55]) k.box('canvas', [u - 0.34, 0.56, -0.9], [u + 0.34, 0.86, -0.66], '#e3d8c4')
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    k.box(LIME, [u - 0.05, 0, v - 0.05], [u + 0.05, 2.25, v + 0.05], '#e6e2da')
    k.lathe('canvas', u * 0.94, v * 0.94, [[0.17, 0.12], [0.1, 1.05], [0.085, 1.15], [0.19, 2.2]], '#f3efe7', 7)
  }
  k.box('canvas', [-1.08, 2.24, -1.08], [1.08, 2.42, 1.08], '#eeeae1', '')
}

const parasol: Draw = (k) => {
  k.lathe('boards', 0, 0, [[0.28, 0], [0.28, 0.07], [0.03, 0.1], [0.03, 2.75]], '#6d5b48', 6)
  k.lathe('canvas', 0, 0, [[0.03, 1.05], [0.15, 1.15], [0.1, 1.75], [0.13, 2.2], [0.03, 2.72]], '#2b3038', 8)
}

export function pools(work: Work) {
  const { k, whole } = work
  k.group = 'own pool'
  const { u: [u0, u1], v: [v0, v1], rim, paved } = POOL
  basin(work, POOL, rim, POOLSIDE, 'pool')
  const y = POOLSIDE
  const [a, b, c, d] = [u0 - paved, v0 - paved, u1 + paved, v1 + paved]
  round(k, 'paving', [a, b, c, d], [u0 - rim, v0 - rim, u1 + rim, v1 + rim], y, PAVING)
  k.cap('paving', rect(POOL_HOUSE.u[0] - 1, POOL_HOUSE.v[1] - 1, POOL_HOUSE.u[1] + 1, b), y, PAVING)
  // its edge, where the lawn begins
  const edge: Spot[] = [[POOL_HOUSE.u[1] + 1, POOL_HOUSE.v[1]], [POOL_HOUSE.u[1] + 1, b], [c, b], [c, d], [a, d]]
  for (let i = 0; i + 1 < edge.length; i++) k.block('slabs', wall(edge[i], edge[i + 1]), 0, Math.hypot(edge[i + 1][0] - edge[i][0], edge[i + 1][1] - edge[i][1]), y - 1.4, y + 0.03, -0.35, 0.02, '#d5c4a6', 'b')

  const beds: Stand[] = []
  const umbrellas: Stand[] = []
  for (let i = 0; i < 8; i++) for (const [u, turn] of [[u1 + 2.9, Math.PI / 2], [u0 - 2.7, -Math.PI / 2]] as const) {
    if (turn < 0 ? i === 4 || i === 5 : i === 1 || i === 3) continue // where the stairs come down, and where the day beds stand
    const v = v0 + 2.1 + i * 3.9
    beds.push({ at: [u, y, v], turn: turn + Math.PI })
    if (i % 2 === 0) umbrellas.push({ at: [u, y, v + 1.95] })
  }
  many(work, 'loungers', lounger, beds)
  many(work, 'parasols', parasol, umbrellas)
  many(work, 'day beds', dayBed, [[u0 - 2.9, -9.6, 1], [u1 + 3, v0 + 6, 1], [u1 + 3, v0 + 13.8, 1], [u1 - 2.4, v0 - 2.9, 0], [u0 + 2.6, v0 - 2.9, 0]].map(([u, v, way]): Stand => ({ at: [u, y, v], turn: way * Math.PI / 2 })))

  k.group = 'own south pool'
  const S = SOUTH_POOL
  basin(work, S, 0.6, LOW_POOL, 'south pool')
  round(k, 'paving', [S.u[0] - 2.4, S.v[0] - 2.4, S.u[1] + 2.4, S.v[1] + 2.4], [S.u[0] - 0.6, S.v[0] - 0.6, S.u[1] + 0.6, S.v[1] + 0.6], LOW_POOL, PAVING)
  const around = rect(S.u[0] - 2.4, S.v[0] - 2.4, S.u[1] + 2.4, S.v[1] + 2.4)
  around.forEach((p, i) => k.face('slabs', wall(p, around[(i + 1) % 4]), 0, Math.hypot(around[(i + 1) % 4][0] - p[0], around[(i + 1) % 4][1] - p[1]), LOW_POOL - 1.2, LOW_POOL, 0, '#d5c4a6'))
  many(work, 'loungers', lounger, Array.from({ length: whole ? 10 : 6 }, (_, i) => ({ at: [S.u[0] + 3 + i * (whole ? 5 : 9), LOW_POOL, S.v[0] - 1.5] as const, turn: 0 })), 'own south furniture')
}

/** The terrace before the house with its wall of yellow stone, and the broad stairs from it down to the pool. */
export function terrace({ k, at }: Work) {
  k.group = 'own terrace'
  const E = TERRACE_EDGE
  const [north, south] = [NORTH - 3, SOUTH + 4]
  const { middle, half, steps, tread } = STAIRS
  k.cap('paving', rect(SET_BACK.u, SET_BACK.from, EAST, SET_BACK.to), TERRACE, PAVING)
  k.cap('paving', rect(EAST, north, E, south), TERRACE, PAVING)
  k.cap('paving', rect(-17, SOUTH, EAST, south), TERRACE, PAVING)
  const foot = (u: number, v: number) => at(u, v) - 0.6
  retaining(k, [[E, north], [E, middle - half - 0.4]], foot(E + 2, 0), TERRACE - 0.13, SANDSTONE)
  retaining(k, [[E, middle + half + 0.4], [E, south], [-17, south]], foot(E + 2, south + 4), TERRACE - 0.13, SANDSTONE)
  retaining(k, [[EAST - 6, north], [E, north]], -2, TERRACE - 0.13, SANDSTONE)
  posted(k, [[E - 0.2, north + 0.3], [E - 0.2, middle - half - 0.3]], TERRACE)
  posted(k, [[E - 0.2, middle + half + 0.3], [E - 0.2, south - 0.2], [-16, south - 0.2]], TERRACE)

  k.group = 'own stairs'
  const [v0, v1] = [middle - half, middle + half]
  const drop = TERRACE - POOLSIDE
  for (let i = 0; i < steps; i++) {
    const [a, b, y] = [E + i * tread, E + (i + 1) * tread, TERRACE - drop * (i + 1) / (steps + 1)]
    const W = wall([b, v0], [b, v1])
    k.face('slabs', W, 0, W.length, y - drop / (steps + 1), y, 0, '#c6b08c')
    k.cap('slabs', rect(a, v0, b, v1), y, '#d8c6a5')
  }
  // white walls on either side, which go down in four steps under square posts
  const N = 4
  const long = steps * tread
  for (const v of [v0 - 0.4, v1]) for (let i = 0; i < N; i++) {
    const [a, b] = [E + i * long / N, E + (i + 1) * long / N]
    const top = TERRACE - drop * i / N + 0.1
    k.box(LIME, [a, POOLSIDE - 1, v], [b, top, v + 0.4], WHITE)
    k.box(LIME, [a - 0.03, top, v - 0.06], [b + 0.03, top + 0.09, v + 0.46], '#e4dccb', '')
    k.box(LIME, [a + 0.05, top + 0.09, v - 0.02], [a + 0.47, top + 1.15, v + 0.42], WHITE)
    k.box(LIME, [a, top + 1.15, v - 0.07], [a + 0.52, top + 1.25, v + 0.47], WHITE, '')
    const W = wall([a + 0.47, v + 0.2], [b, v + 0.2])
    k.quad('railing', W.at(0, top + 0.09, 0), W.at(W.length, top + 0.09, 0), W.at(W.length, top + 1, 0), W.at(0, top + 1, 0), BLACK, [[0, 0], [W.length, 0], [W.length, 1], [0, 1]])
    if (i === N - 1) k.box(LIME, [b - 0.42, top + 0.09, v - 0.02], [b, top + 1.15, v + 0.42], WHITE)
  }
}

/** One long table under four old olives, laid for ten. */
export function laidTable(work: Work) {
  const { k, at } = work
  const [u, v] = TABLE
  const y = at(u, v)
  k.group = 'own table'
  k.box('canvas', [u - 0.56, y + 0.14, v - 4.5], [u + 0.56, y + 0.76, v + 4.5], '#efebe2')
  for (let i = 0; i < 5; i++) {
    const at0 = v - 3.6 + i * 1.8
    for (const way of [-1, 1]) k.lathe(LIME, u + way * 0.33, at0, [[0.13, y + 0.765], [0.15, y + 0.79], [0, y + 0.78]], '#f7f4ec', 8)
    if (i % 2) k.lathe('canvas', u, at0 + 0.9, [[0.05, y + 0.76], [0.09, y + 0.9], [0.05, y + 1]], '#7d8f86', 6)
  }
  many(work, 'chairs', (c) => {
    for (const side of [-0.2, 0.2]) for (const d of [-0.2, 0.2]) c.box('boards', [d - 0.02, 0, side - 0.02], [d + 0.02, d < 0 ? 0.9 : 0.43, side + 0.02], '#4c3d30')
    c.box('boards', [-0.22, 0.42, -0.22], [0.22, 0.47, 0.22], '#b89d72', '')
    for (const h of [0.58, 0.74, 0.88]) c.box('boards', [-0.22, h, -0.2], [-0.18, h + 0.06, 0.2], '#4c3d30', '')
  }, Array.from({ length: 10 }, (_, i) => ({ at: [u + (i % 2 ? 0.95 : -0.95), y, v - 3.6 + (i >> 1) * 1.8] as const, turn: i % 2 ? Math.PI : 0 })))
}

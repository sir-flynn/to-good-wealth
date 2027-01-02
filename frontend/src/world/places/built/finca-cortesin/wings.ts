import type { Spot } from '../../kit/building/Faces'
import { rail } from '../../kit/building/classical'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { BLACK, LONG_HOUSE, PAVING, POOL_HOUSE, POOLSIDE, WHITE, WING } from './measures'
import { arches, awning, chimney, eaves, french, hipped, LIME, leanTo, pierced, type Plot, small } from './parts'

/** The roof over each part of the long wing, and how far forward it stands. */
const PARTS = [[0, 8.3], [3.4, 7.7], [-1, 8.9], [4.2, 8], [0.6, 7.4], [4.6, 8.7], [1, 7.8]] as const
const FRONT = 70

/** The long wing below the second house, in seven parts that step forward and back, each storey with its terrace. */
export function longWing({ k, at }: Work) {
  k.group = 'own long wing'
  const ground = at(WING.west + 58, FRONT + 8)
  PARTS.forEach(([out, high], i) => {
    const [u0, u1, v0, v1] = [WING.west + i * WING.step, WING.west + (i + 1) * WING.step, WING.back + (i % 2), FRONT + out]
    const top = ground + high + 1.4
    const floor = (n: number) => ground + 0.4 + n * 3.05
    const S = wall([u1, v1], [u0, v1])
    const bays = [2.9, 8.35, 13.8]
    const doors = (n: number) => bays.map((s) => french(s, floor(n), { w: n ? 1.5 : 2.2, floor: n, y1: floor(n) + 2.35 }))
    pierced(k, S, ground - 2, top, [...doors(0), ...doors(1), ...(high > 7.8 ? doors(2).filter((_, j) => j !== i % 3) : [])], WHITE)
    for (const s of bays) k.quad('railing', S.at(s + 0.85, floor(1), 0.12), S.at(s - 0.85, floor(1), 0.12), S.at(s - 0.85, floor(1) + 1, 0.12), S.at(s + 0.85, floor(1) + 1, 0.12), BLACK, [[1.7, 0], [0, 0], [0, 1], [1.7, 1]])
    if (i % 2) for (const s of bays) awning(k, S, s, 1.9, floor(1) + 2.55)
    if (i % 3 === 0) { // arches before the ground floor of every third part, with a terrace on them
      const A = wall([u1, v1 + 2.8], [u0, v1 + 2.8])
      arches(k, A, { at: bays, wide: 3, foot: ground, spring: ground + 1.35, y0: ground - 2, y1: floor(1) + 0.75, deep: 0.4 })
      k.cap('slabs', rect(u0, v1, u1, v1 + 2.5), floor(1) - 0.04, PAVING)
      for (const [a, b] of [[[u0, v1 + 2.8], [u0, v1]], [[u1, v1], [u1, v1 + 2.8]]] as [Spot, Spot][]) pierced(k, wall(a, b), ground - 2, floor(1) + 0.75, [], WHITE)
    }
    for (const [a, b] of [[[u0, v1], [u0, v0]], [[u1, v0], [u1, v1]]] as [Spot, Spot][]) pierced(k, wall(a, b), ground - 2, top, (i === 0 && a[0] === u0) || (i === 6 && a[0] === u1) ? [small(5, floor(1) + 0.8), small(10, floor(1) + 0.8), small(5, floor(0) + 0.8)] : [], WHITE)
    pierced(k, wall([u0, v0], [u1, v0]), ground - 2, top, bays.flatMap((s) => [small(s, floor(1) + 0.9), small(s, floor(0) + 0.9)]), WHITE)
    eaves(k, rect(u0, v0, u1, v1), top)
    hipped(k, [u0, v0, u1, v1], top)
    if (i % 2 === 0) chimney(k, [u0 + 5, (v0 + v1) / 2 + 2], top, top + 3.9)
  })
  // small gardens before the rooms, each behind a low white wall
  for (let i = 0; i < 14; i++) {
    const [a, b] = [WING.west + i * WING.step / 2, WING.west + (i + 1) * WING.step / 2]
    const out = PARTS[i >> 1][0] + FRONT + 6.5
    const y = ground - 0.6
    k.box(LIME, [a, y - 1, out], [b - 0.02, y + 1.5, out + 0.28], WHITE)
    k.box(LIME, [a, y - 1, out - 6.5], [a + 0.26, y + 1.5, out], WHITE)
  }
}

/** The pool house: one storey, long and low, with a pergola before it where breakfast is laid. */
export function poolHouse({ k, whole }: Work) {
  k.group = 'own pool house'
  const { u: [u0, u1], v: [v0, v1], eaves: high } = POOL_HOUSE
  const [y, top] = [POOLSIDE, POOLSIDE + high]
  const S = wall([u1, v1], [u0, v1])
  const bays = [3.2, 8, 12.6, 18.4, 23, 27.8]
  pierced(k, S, y - 1, top, bays.map((s, i): Opening => ({ s, w: i === 2 || i === 3 ? 3 : 2.1, y0: y + 0.05, y1: y + 2.5, nx: 4, ny: 4, type: GLAZING.greenFrame, recess: 0.32, sill: false, floor: 1 })), WHITE)
  pierced(k, wall([u0, v0], [u1, v0]), y - 2, top, [4, 12, 20, 27].map((s): Opening => ({ s, w: 1.1, y0: y + 1, y1: y + 2.3, nx: 2, ny: 2, type: GLAZING.door })), WHITE)
  for (const [a, b] of [[[u0, v1], [u0, v0]], [[u1, v0], [u1, v1]]] as [Spot, Spot][]) pierced(k, wall(a, b), y - 2, top, [4, 9].map((s): Opening => ({ s, w: 1.2, y0: y + 0.9, y1: y + 2.4, nx: 2, ny: 3, type: GLAZING.door, recess: 0.28 })), WHITE)
  eaves(k, rect(u0, v0, u1, v1), top)
  hipped(k, [u0, v0, u1, v1], top, { pitch: 0.364 })
  chimney(k, [u0 + 8, -38], top, top + 3.3)
  chimney(k, [u1 - 7, -36], top, top + 3.1, true)
  // the pergola: dark posts, two beams, and laths across them for the vine to lie on
  const [DEEP, HEAD] = [4, y + 2.75]
  const WOOD = '#3a332e'
  for (let i = 0; i <= 8; i++) {
    const u = u0 + 1.5 + i * (u1 - u0 - 3) / 8
    k.box('boards', [u - 0.08, y, v1 + DEEP - 0.24], [u + 0.08, HEAD, v1 + DEEP - 0.08], WOOD)
  }
  k.box('boards', [u0 + 0.9, HEAD, v1 + DEEP - 0.27], [u1 - 0.9, HEAD + 0.18, v1 + DEEP - 0.05], WOOD, '')
  const laths = whole ? 44 : 16
  for (let i = 0; i <= laths; i++) {
    const u = u0 + 1.2 + i * (u1 - u0 - 2.4) / laths
    k.box('boards', [u - 0.04, HEAD + 0.18, v1], [u + 0.04, HEAD + 0.28, v1 + DEEP + 0.25], WOOD, '')
  }
  // tables laid under it
  for (let i = 0; i < 6; i++) {
    const [u, v] = [u0 + 4 + i * 4.7, v1 + 2.2]
    k.lathe('canvas', u, v, [[0.62, y + 0.06], [0.56, y + 0.5], [0.52, y + 0.76], [0, y + 0.77]], '#e8e4da', whole ? 10 : 6)
    for (const way of [-1, 1]) chair(k, u + way * 0.95, v, y, way)
  }
}

/** A dark chair with a pale seat, its back away from the table. */
export function chair(k: Kit, u: number, v: number, y: number, way: number) {
  k.box('canvas', [u - 0.23, y + 0.4, v - 0.23], [u + 0.23, y + 0.48, v + 0.23], '#d9cfba', '')
  const back = u + way * 0.22
  k.box('iron', [back - 0.025, y, v - 0.24], [back + 0.025, y + 0.95, v - 0.19], BLACK)
  k.box('iron', [back - 0.025, y, v + 0.19], [back + 0.025, y + 0.95, v + 0.24], BLACK)
  k.box('canvas', [back - 0.03, y + 0.6, v - 0.2], [back + 0.03, y + 0.92, v + 0.2], '#54493c', '')
  for (const side of [-0.2, 0.2]) k.box('iron', [u - way * 0.2 - 0.02, y, v + side - 0.02], [u - way * 0.2 + 0.02, y + 0.42, v + side + 0.02], BLACK)
}

/** The long house in the north, of two storeys. */
export function longHouse({ k, at }: Work) {
  k.group = 'own long house'
  const [u0, v0, u1, v1] = LONG_HOUSE
  const y = at((u0 + u1) / 2, v1 + 2)
  const top = y + 6
  const floors = (s: number) => [small(s, y + 0.9), small(s, y + 3.9, { y1: y + 5.3 })]
  const fronts: [Spot, Spot][] = [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]]
  for (const [a, b] of fronts) {
    const W = wall(a, b)
    const n = Math.round(W.length / 5.2)
    pierced(k, W, y - 2, top, Array.from({ length: n }, (_, i) => floors((i + 0.5) * W.length / n)).flat(), WHITE)
  }
  eaves(k, rect(u0, v0, u1, v1), top)
  hipped(k, [u0, v0, u1, v1] as Plot, top)
  const S = wall([u1, v1], [u0, v1])
  leanTo(k, S, 12, 32, y + 3.6, 3)
  for (const s of [12.2, 17, 22, 27, 31.8]) k.block(LIME, S, s - 0.18, s + 0.18, y - 1, y + 2.5, 2.7, 3.04, WHITE)
  for (const u of [6, 20, 36]) chimney(k, [u, -76], top, top + 4.2)
  rail(k, [S.spot(40), S.spot(33)], y + 3.4, 1, BLACK)
}

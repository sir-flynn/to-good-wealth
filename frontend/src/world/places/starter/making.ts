import { surround } from '../kit/building/classical'
import { type Opening, wall } from '../kit/building/Walls'
import type { Pen } from '../kit/land/plan'
import { flat, rect } from '../built/curves'
import type { Made, Work } from '../built/kind'
import { BAYS, EAST, EAVES, FLOOR, NORTH, RIDGE, ROOF, SOUTH, TRIM, UPPER, WALL, WEST } from './measures'

/** How thick the edge of the roof is, and the colour under it, which the sky hardly reaches. */
const [THICK, UNDER] = [0.24, '#b3aea4']

/** One side of the house: two rows of windows, and a door in the middle of the front. */
function side({ k }: Work, from: readonly [number, number], to: readonly [number, number], bays: readonly number[], door = false) {
  const W = wall(from, to)
  const windows = bays.flatMap((s): Opening[] => [FLOOR + 0.9, UPPER + 0.9].map((y0, floor) => ({ s: W.length / 2 + s, w: 1.2, y0, y1: y0 + 1.7, nx: 2, ny: 4, floor })))
  k.front('stucco', W, FLOOR - 2, EAVES, windows, WALL)
  for (const each of windows) surround(k, W, each, 'plain')
  if (!door) return
  const middle = W.length / 2
  k.block('painted', W, middle - 0.55, middle + 0.55, FLOOR, FLOOR + 2.3, 0, 0.07, '#31473a')
  surround(k, W, { s: middle, w: 1.1, y0: FLOOR, y1: FLOOR + 2.3 }, 'gable')
}

function house(work: Work) {
  const { k } = work
  k.group = 'own house'
  k.trim = { finish: 'painted', colour: TRIM, reveal: TRIM }
  // clockwise as seen from above, so that every wall faces outwards
  side(work, [EAST, SOUTH], [WEST, SOUTH], BAYS, true)
  side(work, [WEST, NORTH], [EAST, NORTH], BAYS)
  side(work, [WEST, SOUTH], [WEST, NORTH], [-2.8, 2.8])
  side(work, [EAST, NORTH], [EAST, SOUTH], [-2.8, 2.8])
  const [w, e, n, s, y] = [WEST - 0.5, EAST + 0.5, NORTH - 0.5, SOUTH + 0.5, EAVES - 0.1]
  k.quad('slate', [w, y, s], [e, y, s], [e, RIDGE, 0], [w, RIDGE, 0], ROOF)
  k.quad('slate', [e, y, n], [w, y, n], [w, RIDGE, 0], [e, RIDGE, 0], ROOF)
  // a face shows from one side only, so the roof has an underside where it stands out over the walls, and boards along its edges
  const [low, top] = [y - THICK, RIDGE - THICK]
  k.quad('painted', [e, low, s], [w, low, s], [w, top, 0], [e, top, 0], UNDER)
  k.quad('painted', [w, low, n], [e, low, n], [e, top, 0], [w, top, 0], UNDER)
  k.quad('painted', [w, low, s], [e, low, s], [e, y, s], [w, y, s], TRIM)
  k.quad('painted', [e, low, n], [w, low, n], [w, y, n], [e, y, n], TRIM)
  k.quad('painted', [e, low, s], [e, top, 0], [e, RIDGE, 0], [e, y, s], TRIM)
  k.quad('painted', [e, top, 0], [e, low, n], [e, y, n], [e, RIDGE, 0], TRIM)
  k.quad('painted', [w, top, 0], [w, low, s], [w, y, s], [w, RIDGE, 0], TRIM)
  k.quad('painted', [w, low, n], [w, top, 0], [w, RIDGE, 0], [w, y, n], TRIM)
  k.tri('stucco', [EAST, EAVES, SOUTH], [EAST, EAVES, NORTH], [EAST, RIDGE - 0.1, 0], WALL)
  k.tri('stucco', [WEST, EAVES, NORTH], [WEST, EAVES, SOUTH], [WEST, RIDGE - 0.1, 0], WALL)
  k.box('paving', [-1.4, FLOOR - 2, SOUTH], [1.4, FLOOR, SOUTH + 1.6], '#b9b3a6')
}

function garden({ plant, lamps, at, flowers, random, k }: Work) {
  plant('broad', [{ at: [-19, -4], high: 13 }, { at: [20, -9], high: 15 }, { at: [26, 9], high: 11 }])
  plant('bush', [{ at: [-10.5, 7.4], high: 1.5 }, { at: [10.6, 7.3], high: 1.6 }])
  flowers(Array.from({ length: 90 }, () => ({ at: [(random() < 0.5 ? -1 : 1) * (2.4 + random() * 6), 7 + random()] as const, size: 0.4, colour: random() < 0.5 ? '#d9566b' : '#f0e6c8' })))
  k.group = 'own lamp posts'
  for (const u of [-2.6, 2.6]) {
    k.lathe('iron', u, 21, [[0.09, at(u, 21)], [0.05, at(u, 21) + 2.5]], '#222326', 6)
    lamps.push({ u, v: 21, y: at(u, 21) + 2.7, round: true })
  }
}

/** The lawn and the path to the door, with u and v as axes. */
function paint(pen: Pen) {
  pen.fillStyle = '#62803a'
  pen.fillRect(-34, -24, 68, 62)
  pen.fillStyle = '#b3a891'
  pen.fillRect(-1.3, 7, 2.6, 31)
}

export const made: Made = {
  clears: [{ ring: flat(rect(-34, -24, 34, 38)) }],
  // level under the house, and the land as it is a little way off
  ground: (u, v, y) => y * Math.min(1, Math.max(0, Math.hypot(Math.max(0, Math.abs(u) - 10), Math.max(0, Math.abs(v) - 9)) / 14)),
  near: { x: -60, z: -60, span: 120 },
  build(work) {
    house(work)
    garden(work)
  },
  paint,
}

import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { BEETHAM, PAINT, TURN } from './measures'
import { around, box, rod } from './parts'

// The skyline: the thin glass tower on Deansgate, the brown one behind it, four of glass by the ring road, the town hall's spire, and in
// the south the viaducts over the canal, with a tram.

const [c, s] = [Math.cos(TURN * Math.PI / 180), Math.sin(-TURN * Math.PI / 180)]
/** From metres away in a direction of the map, in degrees from north. */
const away = (metres: number, degrees: number): Spot => {
  const [x, z] = [metres * Math.sin(degrees * Math.PI / 180), -metres * Math.cos(degrees * Math.PI / 180)]
  return [x * c + z * s, z * c - x * s]
}

/** An upright block of one finish, with a flat top and, where it stands out over another, an underside. */
function slab(k: Kit, finish: string, [u0, v0, u1, v1]: readonly [number, number, number, number], y0: number, y1: number, colour: string, under = false) {
  for (const W of around(box(u0, v0, u1, v1))) k.quad(finish, W.at(W.length, y0), W.at(0, y0), W.at(0, y1), W.at(W.length, y1), colour, [[0, y0], [W.length, y0], [W.length, y1], [0, y1]])
  k.cap('lead', box(u0, v0, u1, v1), y1, '#5b5f66')
  if (under) k.quad('lead', [u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], '#3a4048')
}

/** Beetham Tower: 169 m and hardly 15 wide, its upper half standing out four metres towards the west over a dark break, with a blade of glass on its roof. */
function beetham(k: Kit) {
  const [u, v] = BEETHAM
  const [w, d] = [7.5, 12]
  k.group = 'own beetham tower'
  const GLASS = '#74868f'
  slab(k, 'tower', [u - w, v - d, u + w, v + d], 15, 82, GLASS)
  slab(k, 'lead', [u - w + 0.8, v - d + 0.8, u + w - 0.8, v + d - 0.8], 82, 86, '#2a3038')
  for (const y of [82.6, 84.6]) for (const W of around(box(u - w + 0.7, v - d + 0.7, u + w - 0.7, v + d - 0.7))) k.face('lit', W, 0.6, W.length - 0.6, y, y + 0.7, 0.05, '#c9a870')
  slab(k, 'tower', [u - w - 4, v - d, u + w, v + d], 86, 158, '#7e909a', true)
  for (const W of around(box(u - w - 4, v - d, u + w, v + d))) for (const end of [0, W.length - 0.5]) k.block('painted', W, end, end + 0.5, 86, 159.5, 0, 0.25, '#b3bcc0')
  // the blade: panes on a frame, seen through
  k.box('painted', [u - w - 4, 158, v - d], [u + w, 159.4, v + d], '#9aa5aa', 'b')
  for (const x of [u - w - 3.6, u - w - 3.4]) {
    const flip = x > u - w - 3.5
    const pts: Point[] = [[x, 159, v - d], [x, 159, v + d], [x, 169, v + d], [x, 169, v - d]]
    if (flip) k.quad('glassroof', pts[1], pts[0], pts[3], pts[2], '#a9b9c0')
    else k.quad('glassroof', pts[0], pts[1], pts[2], pts[3], '#a9b9c0')
  }
  for (let i = 0; i <= 8; i++) rod(k, 'painted', [u - w - 3.5, 159, v - d + i * 3], [u - w - 3.5, 169, v - d + i * 3], 0.12, '#8b979d')
  for (const y of [162.3, 165.6, 169]) rod(k, 'painted', [u - w - 3.5, y, v - d], [u - w - 3.5, y, v + d], 0.12, '#8b979d')
}

function towers(k: Kit) {
  k.group = 'own far towers'
  const [a, b] = away(237, 120)
  slab(k, 'tower', [a - 9, b - 11, a + 9, b + 11], -2, 130, '#8a6a52')
  slab(k, 'tower', [a - 6, b - 8, a + 9, b + 11], 130, 136, '#7a5c48')
  for (const [i, high] of [201, 158, 141, 180].entries()) {
    const [u, v] = away(380 + (i % 3) * 32 + i * 9, 171 + i * 3)
    const [wide, deep] = [24, i % 3 ? 24 : 30]
    slab(k, 'tower', [u - wide / 2, v - deep / 2, u + wide / 2, v + deep / 2], -9, high, '#70838f')
    slab(k, 'lead', [u - wide / 2 + 3, v - deep / 2 + 3, u + wide / 2 - 3, v + deep / 2 - 3], high, high + 4, '#4a525a')
  }
  // here and there a block that stands over its neighbours
  const random = chance(1996)
  for (let i = 0; i < 14; i++) {
    const [u, v] = away(330 + random() * 230, i * 360 / 14 + random() * 12)
    const high = 34 + random() ** 2 * 44
    slab(k, 'tower', [u - 9 - random() * 6, v - 9, u + 9 + random() * 5, v + 9 + random() * 8], -9, high, ['#8f8a80', '#7c8790', '#9a8672'][Math.floor(random() * 3)])
  }
}

/** The town hall: a clock tower of stone that goes over into a spire, and long steep roofs at its foot. */
function townHall(k: Kit) {
  k.group = 'own town hall'
  const [u, v] = away(640, 57)
  const DIM = '#8f7f66'
  k.box('ashlar', [u - 34, -4, v - 26], [u + 34, 24, v + 26], DIM)
  k.quad('slate', [u - 34, 24, v + 26], [u + 34, 24, v + 26], [u + 24, 34, v], [u - 24, 34, v], PAINT.slate)
  k.quad('slate', [u + 34, 24, v - 26], [u - 34, 24, v - 26], [u - 24, 34, v], [u + 24, 34, v], PAINT.slate)
  k.box('ashlar', [u - 5.5, 20, v - 5.5], [u + 5.5, 52, v + 5.5], DIM)
  k.lathe('lit', u - 5.6, v, [[0.01, 46]], '#ffe0a8', 6)
  k.lathe('ashlar', u, v, [[5.6, 52], [5.2, 62], [5.9, 62.6], [4.4, 64], [1.6, 77], [0.2, 85]], DIM, 8)
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.lathe('ashlar', u + x * 5, v + z * 5, [[1.1, 50], [1.1, 58], [0, 64]], DIM, 5)
}

/** Four railways side by side over the canal: three on round brick arches, one on iron lattice. */
function viaducts({ k, at, whole }: Work) {
  k.group = 'own viaducts'
  const lines = [[172, 12, '#7c4334'], [192, 14.5, '#8a5442'], [231, 17, '#6f4036']] as const
  const [span, pier] = [13, 2.6]
  for (const [v, top, colour] of lines) for (const side of [1, -1]) for (let u = -195; u < 195; u += span + pier) {
    const y = at(u, v) - 2
    const spring = top - 7
    const face = v + side * 4
    const [a, b] = [u + pier, u + pier + span]
    const quad = (x0: number, x1: number, y0: number, y1: number) => (side > 0 ? k.quad('bond', [x0, y0, face], [x1, y0, face], [x1, y1, face], [x0, y1, face], colour) : k.quad('bond', [x1, y0, face], [x0, y0, face], [x0, y1, face], [x1, y1, face], colour))
    quad(u, a, y, top)
    const steps = whole ? 8 : 5
    const r = span / 2
    for (let i = 0; i < steps; i++) { // the brick over the arch, and its underside
      const [t0, t1] = [Math.PI - i / steps * Math.PI, Math.PI - (i + 1) / steps * Math.PI]
      const [x0, x1, h0, h1] = [a + r + Math.cos(t0) * r, a + r + Math.cos(t1) * r, spring + Math.sin(t0) * r * 0.8, spring + Math.sin(t1) * r * 0.8]
      const pts: Point[] = [[x0, h0, face], [x1, h1, face], [x1, top, face], [x0, top, face]]
      if (side > 0) {
        k.quad('bond', pts[0], pts[1], pts[2], pts[3], colour)
        k.quad('bond', [x0, h0, v - 4], [x1, h1, v - 4], [x1, h1, v + 4], [x0, h0, v + 4], '#5b3228')
      } else k.quad('bond', pts[1], pts[0], pts[3], pts[2], colour)
    }
    if (side > 0) {
      k.quad('bond', [a, y, v + 4], [a, y, v - 4], [a, spring, v - 4], [a, spring, v + 4], '#5b3228')
      k.quad('bond', [b, y, v - 4], [b, y, v + 4], [b, spring, v + 4], [b, spring, v - 4], '#5b3228')
    }
    k.box('ashlar', [u, top, face - 0.35], [u + span + pier, top + 1.1, face + 0.35], '#9a8a72', '')
    if (side > 0) k.quad('lead', [u, top + 0.1, v + 4], [u + span + pier, top + 0.1, v + 4], [u + span + pier, top + 0.1, v - 4], [u, top + 0.1, v - 4], '#6b655e')
  }
  // the one of iron: round columns in pairs, and girders of crossed bars
  const [v, top] = [211, 18]
  for (let u = -190; u <= 190; u += 38) for (const w of [-3.4, 3.4]) {
    const y = at(u, v + w) - 2
    k.lathe('ashlar', u, v + w, [[2.2, y], [2.2, y + 5]], '#8a7a64', 8)
    k.lathe('painted', u, v + w, [[1.4, y + 5], [1.2, top - 3.6], [1.7, top - 3]], '#4a5a58', 8)
  }
  for (const w of [-4.2, 4.2]) {
    for (const y of [top - 3, top]) k.box('painted', [-195, y - 0.25, v + w - 0.2], [195, y + 0.25, v + w + 0.2], '#4a5a58', '')
    for (let u = -195; u < 192; u += whole ? 3 : 6) for (const way of whole ? [1, -1] : [1]) rod(k, 'painted', [u, way > 0 ? top - 3 : top, v + w], [u + (whole ? 3 : 6), way > 0 ? top : top - 3, v + w], 0.11, '#4a5a58')
  }
  k.quad('lead', [-195, top - 0.2, v + 4], [195, top - 0.2, v + 4], [195, top - 0.2, v - 4], [-195, top - 0.2, v - 4], '#57534e')
}

/** A tram of two cars in yellow and grey, over the arches. */
function tram({ k }: Work) {
  k.group = 'own tram'
  const [v, y] = [192, 15.2]
  for (const u of [-40, -24.8]) {
    k.box('gloss', [u, y, v - 1.3], [u + 14.6, y + 1.1, v + 1.3], '#8d9294')
    k.box('gloss', [u, y + 2.3, v - 1.3], [u + 14.6, y + 3.4, v + 1.3], '#dba520')
    for (const side of [1, -1]) {
      const pts: Point[] = [[u, y + 1.1, v + side * 1.31], [u + 14.6, y + 1.1, v + side * 1.31], [u + 14.6, y + 2.3, v + side * 1.31], [u, y + 2.3, v + side * 1.31]]
      const metres: Spot[] = [[0, 0.9], [14.6, 0.9], [14.6, 2.1], [0, 2.1]]
      if (side > 0) k.quad('shop', pts[0], pts[1], pts[2], pts[3], '#d8c08a', metres)
      else k.quad('shop', pts[1], pts[0], pts[3], pts[2], '#d8c08a', metres)
    }
    for (const x of [u, u + 14.6]) k.box('gloss', [x - 0.1, y + 0.4, v - 1.2], [x + 0.1, y + 3.3, v + 1.2], '#2a2c30', '')
  }
}

export function far(work: Work) {
  const { k, whole } = work
  beetham(k)
  towers(k)
  townHall(k)
  viaducts(work)
  if (whole) tram(work)
}

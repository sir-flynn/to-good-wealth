import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import { BRIDGE, HALF, SHED, STATION } from './measures'
import { SAND } from './parts'
import { LAID, type Site } from './rise'

const [BLUE, DARK, PIER] = ['#5f7482', '#43525c', '#9b9080']
const { west, east, north, iron: [from, to], south } = BRIDGE
const ARCHES = 3
const [THICK, SPRING, CROWN] = [5, -10.4, -1.9]
const SPAN = (to - from - THICK * (ARCHES - 1)) / ARCHES

/** The edge of the bridge: iron panels between short piers of stone. `way` is the side it is seen from, 1 for the east. */
function parapet(k: Kit, u: number, v0: number, v1: number, fine: boolean) {
  k.box('gloss', [u - 0.1, 0, v0], [u + 0.1, 1.15, v1], BLUE)
  k.box('gloss', [u - 0.2, 1.15, v0], [u + 0.2, 1.3, v1], DARK, '')
  const n = Math.round((v1 - v0) / 12)
  for (let i = 0; i <= n; i++) {
    const v = v0 + (v1 - v0) * i / n
    k.box(SAND, [u - 0.36, -0.6, v - 0.55], [u + 0.36, 1.5, v + 0.55], PIER, '')
    k.box(SAND, [u - 0.45, 1.5, v - 0.64], [u + 0.45, 1.68, v + 0.64], '#b0a48f', '')
    if (fine && i < n) for (let j = 1; j < 6; j++) for (const d of [-0.13, 0.13]) k.box('gloss', [u + d - 0.03, 0.2, v + j * (v1 - v0) / n / 6 - 0.06], [u + d + 0.03, 1.1, v + j * (v1 - v0) / n / 6 + 0.06], DARK)
  }
}

/** The level bridge beside the hotel: stone at its ends, and three arches of blue-grey iron over the station. */
export function bridge({ k, detail }: Site) {
  const fine = detail.mouldings
  k.group = 'own bridge'
  const foot = STATION - 1
  for (const [a, b] of [[HALF, from], [to, south]]) for (const [p, q] of [[[east, a], [east, b]], [[west, b], [west, a]]] as const) k.face(SAND, wall(p, q), 0, b - a, foot, 0, 0, PIER)
  k.face(SAND, wall([east, north], [east, HALF]), 0, HALF - north, foot, 0, 0, PIER)
  const N = fine ? 18 : 10
  const under = (t: number) => SPRING + (CROWN - SPRING) * Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2 * 0.985))
  for (let arch = 0; arch < ARCHES; arch++) {
    const v0 = from + arch * (SPAN + THICK)
    for (let i = 0; i < N; i++) {
      const [t0, t1] = [i / N, (i + 1) / N]
      const [a, b, y0, y1] = [v0 + t0 * SPAN, v0 + t1 * SPAN, under(t0), under(t1)]
      for (const [u, way] of [[east, 1], [west, -1]] as const) {
        const face = (low0: number, low1: number, high0: number, high1: number, out: number, colour: string) => {
          const at = (v: number, y: number): Point => [u + way * out, y, v]
          if (way > 0) k.quad('gloss', at(b, low1), at(a, low0), at(a, high0), at(b, high1), colour)
          else k.quad('gloss', at(a, low0), at(b, low1), at(b, high1), at(a, high0), colour)
        }
        face(y0, y1, -0.15, -0.15, -0.3, DARK)
        face(y0 - 0.15, y1 - 0.15, y0 + 0.6, y1 + 0.6, 0.06, BLUE) // the rib
        if (fine && Math.min(y0, y1) < -2.6) k.box('gloss', [u - 0.16, Math.max(y0, y1) + 0.3, b - 0.12], [u + 0.16, -0.5, b + 0.12], BLUE) // the posts on it
      }
      k.quad('gloss', [east, y0 - 0.15, a], [east, y1 - 0.15, b], [west, y1 - 0.15, b], [west, y0 - 0.15, a], DARK)
    }
    if (arch < ARCHES - 1) {
      k.box(SAND, [west - 0.9, foot, v0 + SPAN], [east + 0.9, SPRING + 1.4, v0 + SPAN + THICK], PIER)
      k.box(SAND, [west - 0.35, SPRING + 1.4, v0 + SPAN + 0.5], [east + 0.35, -0.2, v0 + SPAN + THICK - 0.5], '#a99d8a', '')
    }
  }
  for (const [u, v] of [[west, from], [west, to], [east, to]]) k.box(SAND, [u - 0.9, foot, v - 2], [u + 0.9, 1.9, v + 2], PIER)
  // the ledge under the parapets, and the parapets
  k.box('gloss', [east - 0.1, -0.5, north], [east + 0.45, -0.05, south], BLUE, '')
  k.box('gloss', [west - 0.45, -0.5, HALF + 1], [west + 0.1, -0.05, south], BLUE, '')
  parapet(k, east + 0.1, 64, south, fine)
  parapet(k, west - 0.1, HALF + 1.2, south, fine)
}

/** The station's roofs: glass in ridges and furrows, filling the valley. */
export function station({ k, whole, detail }: Site) {
  const { west: u0, east: u1, north: v0, south: v1, gutter, ridge } = SHED
  k.group = 'own station'
  if (!whole && !detail.shadows) { // one folded sheet, of broader folds
    fold(14)
  } else fold(7)
  function fold(step: number) {
    for (let u = u0; u < u1 - 1; u += step) {
      const [m, e] = [u + step / 2, u + step]
      k.quad('ridges', [u, gutter, v0], [u, gutter, v1], [m, ridge, v1], [m, ridge, v0], '#6f7f86')
      k.quad('ridges', [e, gutter, v1], [e, gutter, v0], [m, ridge, v0], [m, ridge, v1], '#6f7f86')
      k.tri('ridges', [u, gutter, v1], [e, gutter, v1], [m, ridge, v1], '#7f8f95')
      k.tri('ridges', [e, gutter, v0], [u, gutter, v0], [m, ridge, v0], '#7f8f95')
      k.box('white', [m - 0.12, ridge - 0.05, v0], [m + 0.12, ridge + 0.1, v1], '#b9bdbb')
      k.box('white', [u - 0.35, gutter - 0.05, v0], [u + 0.35, gutter + 0.12, v1], '#a3a7a5')
    }
  }
  for (const v of [v0, v1]) k.box('white', [u0, gutter - 0.55, v - 0.15], [u1, gutter + 0.02, v + 0.15], '#c3c6c3')
  for (const u of [u0, u1]) k.box(SAND, [u - 0.4, STATION - 1, v0], [u + 0.4, gutter + 0.3, v1], PIER)
  k.quad(SAND, [u0, STATION - 1, v1], [u1, STATION - 1, v1], [u1, gutter - 0.5, v1], [u0, gutter - 0.5, v1], PIER)
  k.quad(SAND, [u1, STATION - 1, v0], [u0, STATION - 1, v0], [u0, gutter - 0.5, v0], [u1, gutter - 0.5, v0], '#6d6a64')
  k.group = LAID
  k.cap('tarmac', rect(-37, 20, BRIDGE.west, v0), STATION, '#55565a') // the road behind the hotel
}

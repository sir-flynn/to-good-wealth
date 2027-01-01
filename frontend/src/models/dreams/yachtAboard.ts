import { Vector3 } from 'three'
import { COVER, MAIN, PLATFORM, UPPER } from '../../world/places/built/aqualot/lines'
import { clayCloth, mauveCloth, plumCloth } from '../kit/finishes'
import { silhouette } from '../kit/people/silhouette'
import { box } from '../sculpt/box'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import type { Fine } from './yachtSkin'

// What makes a deck one to live on: beds in the sun, sofas, tables, and a few people.

export function aboard(s: Sculptor, fine: Fine): void {
  const high = fine === 'high'
  const bevel = high ? 0.1 : 0
  const pad = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skin = P.linen) => box(s, [x0, x1], [y0, y1], [Math.min(z0, z1), Math.max(z0, z1)], skin, { bevel })
  /** A bed in the sun on a low frame, its head towards the bow. */
  const bed = (x: number, y: number, z: number) => {
    if (high) box(s, [x, x + 2.1], [y, y + 0.22], [z - 0.36, z + 0.36], P.teak)
    pad(x - 0.02, x + 1.5, y + 0.22, y + 0.42, z - 0.4, z + 0.4)
    pad(x + 1.45, x + 2.1, y + 0.22, y + 0.85, z - 0.4, z + 0.4)
  }
  /** A sofa in the shape of a U, open aft or forward. */
  const lounge = (x: number, y: number, wide: number, way: number, skin = P.linen) => {
    pad(x, x + way * 1, y, y + 0.45, -wide, wide)
    pad(x + way * 0.75, x + way * 1.05, y + 0.4, y + 0.9, -wide, wide, skin)
    for (const side of [-1, 1]) pad(Math.min(x - way * 2, x + way * 0.1), Math.max(x - way * 2, x + way * 0.1), y, y + 0.45, side * wide, side * (wide - 1))
    if (high) pad(Math.min(x - way * 1.5, x - way * 0.7), Math.max(x - way * 1.5, x - way * 0.7), y + 0.1, y + 0.4, -wide + 1.6, wide - 1.6, P.teak)
  }
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) bed(22.6 + i * 3.2, MAIN, side * 4.6)
  // parasols over the first and the last of them
  for (const side of [-1, 1]) for (const x of high ? [25.2, 31.6] : []) {
    box(s, [x - 0.04, x + 0.04], [MAIN, MAIN + 2.5], [side * 5.35 - 0.04, side * 5.35 + 0.04], P.bronze)
    const ring = (n: number, r: number, y: number) => new Vector3(x + Math.cos(n * Math.PI / 4) * r, y, side * 5.1 + Math.sin(n * Math.PI / 4) * r)
    const up = new Vector3(0, 1, 0)
    for (let n = 0; n < 8; n++) s.triangle(s.vertex(ring(n + 1, 1.45, MAIN + 2.35), up, P.linen), s.vertex(ring(n, 1.45, MAIN + 2.35), up, P.linen), s.vertex(ring(n, 0, MAIN + 2.75), up, P.linen))
  }
  lounge(41.4, UPPER + 0.03, 2.9, 1, plumCloth)
  // a long table under the third deck's roof, and somewhere to lie above it
  if (high) {
    box(s, [43.7, 45.1], [COVER + 0.72, COVER + 0.8], [-2.6, 2.6], P.teak)
    for (const z of [-1.7, 1.7]) box(s, [44.2, 44.6], [COVER, COVER + 0.72], [z - 0.2, z + 0.2], P.bronze)
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
      const [x, z] = [44.4 + side * 1.15, -2.1 + i * 1.05]
      box(s, [x - 0.24, x + 0.24], [COVER + 0.03, COVER + 0.48], [z - 0.24, z + 0.24], P.linen)
      box(s, [x + side * 0.2 - 0.04, x + side * 0.2 + 0.04], [COVER + 0.48, COVER + 0.9], [z - 0.24, z + 0.24], P.linen)
    }
  } else pad(43.6, 45.2, COVER, COVER + 0.75, -2.6, 2.6, P.teak)
  lounge(51, 16.73, 2.6, 1, mauveCloth)
  for (const side of [-1, 1]) pad(49.4, 52.6, 20.03, 20.4, side * 0.5, side * 2.6)
  if (!high) return
  lounge(66.4, 20.03, 2.2, 1, plumCloth)
  const coats = [P.linen, plumCloth, mauveCloth, clayCloth]
  for (const [i, [x, y, z]] of ([[3.6, PLATFORM, 4.6], [30.5, MAIN, 3.4], [36, MAIN, -3.4], [36.9, MAIN, -2.8], [37.2, UPPER, 3.6], [42.2, COVER, 4.4], [56.2, 20, 1.2], [5.2, PLATFORM, -4.9]] as const).entries()) silhouette(s, new Vector3(x, y, z), 1.75, coats[i % 4])
}

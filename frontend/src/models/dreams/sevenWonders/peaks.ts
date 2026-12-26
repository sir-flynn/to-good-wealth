import { Euler, Matrix4, SphereGeometry } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { ground } from '../../kit/ground/ground'
import { place } from '../../kit/placing/place'
import { placed } from '../../kit/placing/placed'
import { slab } from '../../kit/shapes/slab'
import { turned } from '../../kit/turned/crisp'
import { signedNoise } from '../../sculpt/noise'
import { forest, limestone, litOpening, marble, meadow, roseShade } from './finishes'

const SUMMIT = 0.74

/** Christ the Redeemer: a 30 m figure on an 8 m base, arms 28 m across, on the wooded peak of Corcovado. */
export function corcovado(s: Sculptor, high: boolean): void {
  const cells = high ? 22 : 10
  const height = (x: number, z: number) => {
    const d = Math.hypot(x * 1.05, z)
    const flank = SUMMIT / (1 + (d / 0.21) ** 3.4)
    return Math.min(SUMMIT - 0.02, flank * (1 + 0.16 * Math.min(1, d * 4) * signedNoise(x * 9, z * 9, 3))) - 0.05 + 0.02 * signedNoise(x * 24, z * 24)
  }
  ground(s, [-0.43, 0.43], [-0.4, 0.44], [cells, cells], height, (x, y, z) => (y > 0.22 && signedNoise(x * 14, y * 5, z * 14) > 0.05 ? P.granite : forest))

  turned(s, [[0.075, SUMMIT - 0.12], [0.085, SUMMIT - 0.01], [0.085, SUMMIT + 0.006]], high ? 16 : 8, P.paleStone)
  box(s, [-0.03, 0.03], [SUMMIT, SUMMIT + 0.09], [-0.03, 0.03], P.darkStone, { bevel: high ? 0.004 : 0 })
  box(s, [-0.07, 0.07], [SUMMIT + 0.006, SUMMIT + 0.012], [0.05, 0.056], P.lampStrip)

  placed(s, place(0, SUMMIT + 0.09, 0), (statue) => {
    const sides = high ? 12 : 6
    const slim = new Matrix4().makeScale(1, 1, 0.72)
    turned(statue, [
      [0.036, 0], [0.034, 0.05], [0.036, 0.15], [0.041, 0.21], [0.047, 0.262], [0.046, 0.285], [0.022, 0.305], [0.013, 0.312],
    ], sides, marble, { matrix: slim, smooth: true })
    statue.add(new SphereGeometry(0.0185, sides, 8), marble, place(0, 0.33, 0.004))
    turned(statue, [[0.021, 0.302], [0.022, 0.33], [0.014, 0.35], [0, 0.352]], sides, marble, { matrix: place(0, 0, -0.004), smooth: true })
    for (const side of [-1, 1]) {
      // straight arms with wide hanging sleeves
      slab(statue, [[0.03 * side, 0.292], [0.03 * side, 0.215], [0.06 * side, 0.235], [0.128 * side, 0.248], [0.132 * side, 0.276]], [-0.014, 0.014], marble)
      box(statue, [-0.014, 0.014], [-0.005, 0.005], [-0.009, 0.009], marble, { bevel: 0.003, matrix: place(0.144 * side, 0.264, 0) })
    }
    // the sash and the long folds of the robe
    for (const x of [-0.02, -0.007, 0.007, 0.02]) box(statue, [x - 0.0025, x + 0.0025], [0.004, 0.17], [0.02, 0.0285], marble)
    box(statue, [-0.004, 0.004], [-0.085, 0.085], [0.028, 0.034], marble, { matrix: place(0.002, 0.2, 0, new Euler(0, 0, 0.42)) })
  })
}

/** Machu Picchu: terraces and roofless granite houses on a saddle, Huayna Picchu standing sheer behind. */
export function machuPicchu(s: Sculptor, high: boolean): void {
  const cells = high ? 24 : 10
  const horn = (x: number, z: number, px: number, pz: number, top: number, wide: number) => top / (1 + (Math.hypot(x - px, z - pz) / wide) ** 2.6)
  ground(s, [-0.43, 0.43], [-0.42, 0.26], [cells, Math.round(cells * 0.8)], (x, z) => {
    const peak = Math.max(horn(x, z, 0.07, -0.24, 1.02, 0.135), horn(x, z, -0.17, -0.22, 0.56, 0.11), 0.32 / (1 + (Math.hypot(x, z) / 0.33) ** 6))
    return peak * (1 + 0.14 * signedNoise(x * 10, z * 10, 7)) - 0.045 + 0.018 * signedNoise(x * 26, z * 26, 1)
  }, (x, y, z) => (signedNoise(x * 13, y * 7, z * 13) > 0.12 && y > 0.12 ? P.granite : forest))

  const terraces = high ? 7 : 4
  for (let i = 0; i < terraces; i++) {
    const t = i / (terraces - 1)
    const y = 0.05 + t * 0.3
    const half = 0.33 - t * 0.1
    const front = 0.36 - t * 0.22
    box(s, [-half, half], [0, y], [-0.08, front], limestone, { bevel: high ? 0.003 : 0 })
    box(s, [-half + 0.006, half - 0.006], [y - 0.002, y + 0.003], [-0.07, front - 0.007], meadow)
  }
  const house = (x: number, y: number, z: number, turn: number) => placed(s, place(x, y, z, turn), (hut) => {
    const [w, d, wall] = [0.034, 0.024, 0.026]
    const put = (a: Span, b: Span, c: Span) => box(hut, a, b, c, limestone)
    put([-w, w], [0, wall], [-d, -d + 0.007])
    put([-w, -0.008], [0, wall], [d - 0.007, d])
    put([0.008, w], [0, wall], [d - 0.007, d])
    for (const at of [-w, w - 0.007]) {
      slab(hut, [[-d, 0], [d, 0], [d, wall], [0, wall + 0.022], [-d, wall]], [at, at + 0.007], limestone, place(0, 0, 0, Math.PI / 2))
    }
    box(hut, [-0.007, 0.007], [0, 0.018], [d - 0.012, d - 0.009], litOpening)
  })
  const top = 0.353
  const row: [number, number, number][] = [[-0.17, 0.09, 0], [-0.085, 0.09, 0], [0, 0.09, 0], [0.12, 0.085, 0.1], [-0.13, 0, 0.05], [-0.03, 0, 0], [0.165, 0, -0.15]]
  for (const [x, z, turn] of high ? row : row.slice(0, 4)) house(x, top, z, turn)
  // the great stair down the terraces
  for (let i = 0; i < 12; i++) box(s, [0.05, 0.078], [0, 0.362 - i * 0.028], [0.13, 0.152 + i * 0.0205], roseShade)
}

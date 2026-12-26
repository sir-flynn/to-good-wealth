import type { Matrix4 } from 'three'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { awning } from './finishes'

interface WindowOptions {
  /** A dark canvas awning on iron arms. */
  shaded?: boolean
  balcony?: boolean
}

/** A tall casement in a deep white wall, facing +z from the middle of its sill. */
export function casement(s: Sculptor, matrix: Matrix4, width: number, height: number, high: boolean, { shaded, balcony }: WindowOptions = {}): void {
  placed(s, matrix, (w) => {
    const half = width / 2
    box(w, [-half - 0.006, half + 0.006], [-0.006, height + 0.006], [-0.004, 0.003], P.bronze)
    box(w, [-half, half], [0, height], [0, 0.005], P.warmWall, { glow: [1, 1.7] })
    if (high) {
      box(w, [-0.003, 0.003], [0, height], [0.002, 0.008], P.bronze)
      box(w, [-half, half], [height * 0.62, height * 0.62 + 0.005], [0.002, 0.008], P.bronze)
    }
    if (shaded) box(w, [-half - 0.014, half + 0.014], [-0.004, 0], [0, 0.07], awning, { matrix: at(0, height + 0.012, 0.002, 1, { pitch: 0.7 }) })
    if (!balcony) return
    box(w, [-half - 0.02, half + 0.02], [-0.014, -0.004], [0, 0.045], P.bronze)
    box(w, [-half - 0.02, half + 0.02], [0.042, 0.046], [0.04, 0.045], P.bronze)
    const bars = high ? 7 : 2
    for (let i = 0; i <= bars; i++) {
      const x = -half - 0.018 + ((width + 0.036) * i) / bars
      box(w, [x - 0.0015, x + 0.0015], [-0.004, 0.044], [0.041, 0.044], P.bronze)
    }
  })
}

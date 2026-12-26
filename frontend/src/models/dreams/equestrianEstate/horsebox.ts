import type { Matrix4 } from 'three'
import { CylinderGeometry } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { cutout } from '../../kit/shapes/cutout'
import * as F from './finishes'

function wheel(s: Sculptor, x: number, z: number, radius: number, high: boolean): void {
  const sides = high ? 16 : 8
  const lie = at(x, radius, z, 1, { roll: Math.PI / 2 })
  s.add(new CylinderGeometry(radius, radius, 0.035, sides), F.tyre, lie)
  s.add(new CylinderGeometry(radius * 0.55, radius * 0.55, 0.039, sides), F.lead, lie)
}

/** A coachbuilt lorry for three horses, 7.5 m long: cab forward (+z), living over it, ramp down at the back. */
export function horsebox(s: Sculptor, matrix: Matrix4, high: boolean): void {
  placed(s, matrix, (h) => {
    const w = 0.125
    const bevel = high ? 0.01 : 0
    const put = (x: Span, y: Span, z: Span, finish = F.lorryPaint) => box(h, x, y, z, finish, { bevel })
    box(h, [-w + 0.02, w - 0.02], [0.045, 0.075], [-0.36, 0.34], P.bronze)
    // the body is a shell, open at the back where the ramp folds down
    put([-w, -w + 0.014], [0.07, 0.36], [-0.38, 0.14])
    put([w - 0.014, w], [0.07, 0.36], [-0.38, 0.14])
    put([-w, w], [0.345, 0.365], [-0.38, 0.14], F.whitePaint)
    put([-w, w], [0.07, 0.36], [0.12, 0.14])
    box(h, [-w + 0.014, w - 0.014], [0.07, 0.08], [-0.38, 0.12], P.warmFloor)
    box(h, [-w + 0.014, w - 0.014], [0.08, 0.345], [0.108, 0.12], P.warmWall)
    box(h, [-w + 0.02, w - 0.02], [0.336, 0.345], [-0.34, 0.1], P.warmCeiling)
    for (const z of [-0.24, -0.08]) box(h, [-w + 0.014, w - 0.014], [0.08, 0.23], [z - 0.006, z + 0.006], P.timberDeck)
    // sleeping space over the cab, with its raked nose
    cutout(h, [[-0.14, 0.235], [-0.35, 0.265], [-0.33, 0.365], [-0.14, 0.365]], [], w * 2, F.lorryPaint, at(0, 0, 0, 1, { yaw: Math.PI / 2 }))
    cutout(h, [[-0.14, 0.05], [-0.38, 0.05], [-0.385, 0.13], [-0.335, 0.235], [-0.14, 0.235]], [], w * 2 - 0.02, F.lorryPaint, at(0, 0, 0, 1, { yaw: Math.PI / 2 }))
    box(h, [-w + 0.025, w - 0.025], [0, 0.082], [-0.002, 0.003], F.boxGlass, { matrix: at(0, 0.141, 0.3825, 1, { pitch: -0.45 }) })
    box(h, [-w + 0.02, w - 0.02], [0.05, 0.075], [0.375, 0.392], P.bronze)
    for (const side of [-1, 1]) {
      const face: Span = side > 0 ? [w - 0.011, w - 0.006] : [-w + 0.006, -w + 0.011]
      const flank: Span = side > 0 ? [w, w + 0.003] : [-w - 0.003, -w]
      box(h, face, [0.145, 0.215], [0.2, 0.3], F.boxGlass)
      for (const z of [-0.3, -0.16, -0.02]) box(h, flank, [0.27, 0.315], [z - 0.035, z + 0.035], F.boxGlass)
      box(h, flank, [0.165, 0.185], [-0.375, 0.135], F.whitePaint)
      box(h, [side * 0.085 - 0.016, side * 0.085 + 0.016], [0.088, 0.108], [0.38, 0.39], P.bulb)
      wheel(h, side * 0.105, 0.27, 0.05, high)
      wheel(h, side * 0.105, -0.22, 0.05, high)
    }
    // ramp with treads and side gates
    placed(h, at(0, 0.075, -0.385, 1, { pitch: -0.3 }), (ramp) => {
      box(ramp, [-w + 0.01, w - 0.01], [-0.012, 0], [-0.24, 0], P.timberDark)
      for (let i = 1; i < 7; i++) box(ramp, [-w + 0.02, w - 0.02], [0, 0.005], [-i * 0.033 - 0.004, -i * 0.033 + 0.004], P.linen)
    })
  })
}

import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { DEEP, FLOOR, HALF, HALLS, LEVELS, SHORT } from './measures'

/** Panels of raised zigzags on two end walls, where one meets them on the way up and sees them from below the yard; and what stands on the roofs and behind the halls: panels for the sun and a tank for the rain. */
export function imigongo({ k, whole }: Work) {
  k.group = 'own panels'
  const panel = (u: number, v: number, y: number, side: 1 | -1, wide: number, high: number) => {
    const out = u + side * 0.07
    const at = (along: number, up: number, d = 0): Point => [out + side * d, y + up, v - side * along]
    k.quad('imigongo', at(-wide / 2, 0), at(wide / 2, 0), at(wide / 2, high), at(-wide / 2, high), '#ffffff', [[0, 0], [4, 0], [4, 3], [0, 3]])
    const bar = (a0: number, a1: number, b0: number, b1: number) => {
      const [v0, v1] = [v - side * a0, v - side * a1]
      k.box('painted', [Math.min(u, out + side * 0.04), y + b0, Math.min(v0, v1)], [Math.max(u, out + side * 0.04), y + b1, Math.max(v0, v1)], '#2a211d', '')
    }
    bar(-wide / 2 - 0.09, wide / 2 + 0.09, -0.09, 0)
    bar(-wide / 2 - 0.09, wide / 2 + 0.09, high, high + 0.09)
    bar(-wide / 2 - 0.09, -wide / 2, 0, high)
    bar(wide / 2, wide / 2 + 0.09, 0, high)
  }
  const [low, middle, top] = HALLS
  panel(low.u - HALF, low.v, low.level + FLOOR + 0.62, -1, 4, 2.7)
  panel(middle.u + HALF, middle.v, middle.level + FLOOR + 0.62, 1, 4, 2.7)

  // a black tank on a stand of brick behind the middle hall
  const [u, v, y] = [-25.6, -4.4, LEVELS.b]
  k.box('handmade', [u - 1, y - 0.2, v - 1], [u + 1, y + 1.5, v + 1], '#a9755a')
  k.lathe('painted', u, v, [[0.92, y + 1.5], [0.95, y + 1.8], [0.9, y + 2.3], [0.95, y + 2.8], [0.9, y + 3.2], [0.5, y + 3.5], [0.28, y + 3.52], [0.28, y + 3.66], [0, y + 3.68]], '#202123', whole ? 16 : 9)

  // panels for the sun on the short roof of the highest hall
  const slope = (z: number) => SHORT.high[1] + (SHORT.low[1] - SHORT.high[1]) * (z - SHORT.high[0]) / (SHORT.low[0] - SHORT.high[0])
  const roof = (x: number, z: number): Point => [top.u + x, top.level + FLOOR + slope(z) + 0.12, top.v + z]
  for (let i = 0; i < 9; i++) {
    const x = -9.4 + i * 2.1
    k.quad('curtain', roof(x, -0.9), roof(x + 2, -0.9), roof(x + 2, -DEEP - 0.7), roof(x, -DEEP - 0.7), '#1d2c47', [[0, 0], [2, 0], [2, 3.6], [0, 3.6]])
  }
}

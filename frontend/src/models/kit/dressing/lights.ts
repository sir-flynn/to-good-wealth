import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { bulb, lampStrip } from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { iron } from '../finishes'
import { ball, drum, rod } from '../shapes/solids'
import type { Point } from '../shapes/solids'

/** Lamps strung between two points on a sagging wire. */
export function festoon(s: Sculptor, from: Point, to: Point, sag: number, lamps: number, detail: Detail): void {
  const at = (t: number): Point => [
    from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t,
  ]
  for (let i = 0; i < lamps; i++) {
    rod(s, at(i / lamps), at((i + 1) / lamps), 0.0025, iron, 3)
    const [x, y, z] = at((i + 0.5) / lamps)
    ball(s, [x, y - 0.012, z], 0.011, detail === 'high' ? 1 : 0, bulb)
  }
}

/** A low garden lamp. */
export function lantern(s: Sculptor, [x, y, z]: Point, height: number): void {
  rod(s, [x, y, z], [x, y + height, z], 0.006, iron)
  box(s, [x - 0.013, x + 0.013], [y + height - 0.036, y + height - 0.006], [z - 0.013, z + 0.013], lampStrip)
  drum(s, [x, y + height - 0.006, z], 0.024, 0.006, 0.014, 6, iron)
}

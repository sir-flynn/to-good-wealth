import { Path, Shape as Outline, ShapeGeometry, Vector2 } from 'three'
import type { Site } from '../../../maps/site'
import { fromGeometry, type Shape } from '../shape'

/** A stretch of water with its islands cut out, just above its level. */
export function layWater({ y, rings: [shore, ...islands] }: Site['water'][number]): Shape {
  const line = (ring: number[]) => Array.from({ length: ring.length / 2 }, (_, i) => new Vector2(ring[i * 2], -ring[i * 2 + 1]))
  const outline = new Outline(line(shore))
  for (const island of islands) outline.holes.push(new Path(line(island)))
  return fromGeometry(new ShapeGeometry(outline).rotateX(-Math.PI / 2).translate(0, y + 0.05, 0), ['position', 'normal'])
}

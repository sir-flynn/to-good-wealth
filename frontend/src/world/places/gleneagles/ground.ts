import type { Spot } from '../kit/building/Faces'
import { arc } from '../kit/building/Kit'
import { Faces } from '../kit/building/Faces'
import { type Ground, groundOf, type Survey } from '../kit/land/survey'
import { type Shape, shapeOf, values } from '../kit/shape'
import { toBuilding, toMap } from './axes'

/** The height of the upper lawn. */
const LAWN = -0.33
/** The round bay in the lawn's wall, where the fountain stands. */
const BAY: Spot = [43.5, 131.2]

const onLawn = (u: number, v: number) => u > -46 && u < 126 && ((v > 117 && v < 138) || Math.hypot(u - BAY[0], v - BAY[1]) < 15.7)

/**
 * The upper lawn ends at a wall, which a grid nine metres apart cannot show. So the grid is let down behind the wall, and a level edge of
 * its own carries the lawn up to it.
 */
export function letDown({ cx, cz, heights }: Survey): Survey {
  const across = cx.length
  /** A plain reading between four points of the grid. */
  const rough = (x: number, z: number) => {
    const i = Math.max(0, cx.findIndex((at) => at >= x) - 1)
    const j = Math.max(0, cz.findIndex((at) => at >= z) - 1)
    const [a, b] = [(x - cx[i]) / (cx[i + 1] - cx[i]), (z - cz[j]) / (cz[j + 1] - cz[j])]
    const h = (p: number, q: number) => heights[(j + q) * across + i + p]
    return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b
  }
  const BEHIND = 152
  const lower = heights.slice()
  cz.forEach((z, j) => cx.forEach((x, i) => {
    const [u, v] = toBuilding(x, z)
    if (u > -50 && u < 130 && v > 124 && v < BEHIND) lower[j * across + i] = Math.min(heights[j * across + i], rough(...toMap(u, BEHIND)))
  }))
  return { cx, cz, heights: lower }
}

/** The ground of the hotel, its upper lawn level. */
export function hotelGround(survey: Survey): Ground {
  const open = groundOf(survey)
  return (x, z) => (onLawn(...toBuilding(x, z)) ? LAWN : open(x, z))
}

/** The level edge of the upper lawn. */
export function lawnEdge(): Shape {
  const strip: Spot[] = [[-46, 117], [126, 117], [126, 138], [58.6, 138], ...arc(BAY, 15.8, 1.13, -1.13, 16), [28.4, 138], [-46, 138]]
  const faces = new Faces(() => 0)
  faces.cap('stone', strip, LAWN, '#ffffff')
  const { position, normal } = faces.raise()[0].shape.attributes
  const turned: number[] = []
  for (let i = 0; i < position.array.length; i += 3) {
    const [x, z] = toMap(position.array[i], position.array[i + 2])
    turned.push(x, LAWN, z)
  }
  return shapeOf({ position: values(turned, 3), normal })
}

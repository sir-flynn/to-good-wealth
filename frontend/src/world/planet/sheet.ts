import { BufferAttribute, BufferGeometry } from 'three'
import { EARTH } from '../globe/enamel'

/** Metres from the place to the first ring. */
const FIRST = 4
/** The last ring stops a little short of the far side of the world, where all of them would meet. */
const LAST = Math.PI * EARTH * 0.985

/** How many rings a planet is drawn with, and how many corners each has. */
export interface Weave { rings: number; spokes: number }
/** As approved. */
export const CLOSE_WOVEN: Weave = { rings: 460, spokes: 384 }
/** A third of the triangles, for the smallest graphics cards. */
export const LOOSE_WOVEN: Weave = { rings: 280, spokes: 216 }

/**
 * One sheet of rings, close together at the place and wider and wider apart, that covers everything from the drive to the far side of the
 * world, so that nothing is ever swapped for something else. Each point is a direction, and the distance along the ground.
 */
export function createSheet({ rings, spokes }: Weave) {
  const step = (LAST / FIRST) ** (1 / (rings - 1))
  const points = new Float32Array(rings * (spokes + 1) * 3)
  for (let i = 0, o = 0; i < rings; i++) for (let j = 0; j <= spokes; j++) {
    const a = ((j % spokes) / spokes) * 2 * Math.PI
    points[o++] = Math.sin(a)
    points[o++] = Math.cos(a)
    points[o++] = FIRST * step ** i
  }
  const index = new Uint32Array((rings - 1) * spokes * 6)
  for (let i = 0, o = 0; i < rings - 1; i++) for (let j = 0; j < spokes; j++) {
    const a = i * (spokes + 1) + j
    const b = a + spokes + 1
    for (const corner of [a, a + 1, b, b, a + 1, b + 1]) index[o++] = corner
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(points, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  const ringAt = (metres: number) => Math.log(Math.max(metres, FIRST) / FIRST) / Math.log(step)
  return {
    geometry,
    /** Draws only from the ring that is too near to matter to the one beyond the horizon. Returns how far off the first of them is. */
    between(near: number, far: number): number {
      const from = Math.max(0, Math.floor(ringAt(near)))
      const to = Math.min(rings - 1, Math.ceil(ringAt(Math.min(Math.PI * EARTH, far))) + 1)
      geometry.setDrawRange(from * spokes * 6, (to - from) * spokes * 6)
      return FIRST * step ** from
    },
  }
}

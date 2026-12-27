import { Vector3 } from 'three'
import { RINGS } from '../../layout'
import { legPose, pathPose } from '../../pieces/travel'
import { OUTER_COUNT, type Spot } from '../../spaces'

const OUTWARDS = 0.52
const ABOVE = 0.07

/** `along` is 0 to 1 from the inner ring to the outer, just as the piece crosses, and 1 to 2 once round the edge of the outer ring, clear of its icons. */
export function ribbonAt(from: Spot, along: number, to = new Vector3()): Vector3 {
  if (along <= 1) {
    const { x, y, z } = legPose({ kind: 'cross', from, to: { ring: 'outer', pos: 0 } }, unsmooth(along), 'glide')
    return to.set(x, y + ABOVE, z)
  }
  const s = (along - 1) * OUTER_COUNT
  const { x, y, z, yaw } = pathPose('outer', s)
  const out = RINGS.outer.pitch * OUTWARDS * Math.min(1, s)
  return to.set(x + Math.cos(yaw) * out, y + ABOVE, z - Math.sin(yaw) * out)
}

/** The time at which an eased crossing has covered this share of the way. */
const unsmooth = (k: number) => 0.5 - Math.sin(Math.asin(1 - 2 * k) / 3)

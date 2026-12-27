import { Vector3 } from 'three'
import { JOINT, RINGS, tileOf } from '../../layout'
import type { Spot } from '../../spaces'

const ABOVE = 0.016

export interface Ground { at: Vector3; half: number; turn: number; out: [number, number] }

/** The top of a space, for something to be lit on it. */
export function groundOf({ ring, pos }: Spot): Ground {
  const { position: [x, y, z], rotation, out } = tileOf(ring, pos)
  return { at: new Vector3(x, y + ABOVE, z), half: (RINGS[ring].pitch - JOINT) / 2, turn: rotation, out }
}

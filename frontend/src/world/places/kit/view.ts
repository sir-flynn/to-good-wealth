import type { Vector3 } from 'three'

/** Where a camera stands, what it looks at, and its lens. Metres on the map, with y up. */
export interface View { eye: Vector3; at: Vector3; fov: number }

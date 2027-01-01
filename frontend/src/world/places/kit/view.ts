import type { Vector3 } from 'three'

/** Where a camera stands, what it looks at, and its lens. Metres on the map, with y up. */
export interface View { eye: Vector3; at: Vector3; fov: number }

/** Narrower pictures than this are of a phone held upright. */
const UPRIGHT = 0.8
/** A view as it suits a picture so many times as wide as high: one of its own for a phone held upright, where there is one. */
export const viewFor = (views: Record<string, View>, upright: Record<string, View>, name: string, aspect: number): View => (aspect < UPRIGHT && Object.hasOwn(upright, name) ? upright[name] : views[name])

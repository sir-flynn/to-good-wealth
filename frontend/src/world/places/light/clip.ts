import { type Matrix4, type Plane, Vector4 } from 'three'

const [clip, far] = [new Vector4(), new Vector4()]
/** Cuts away all that lies behind a plane, which is given in the camera's own axes: the nearest that its lens sees becomes the plane itself. For whatever stands behind a mirror. */
export function cutAt({ elements: e }: Matrix4, { normal, constant }: Plane) {
  clip.set(normal.x, normal.y, normal.z, constant)
  far.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
  clip.multiplyScalar(2 / clip.dot(far))
  ;[e[2], e[6], e[10], e[14]] = [clip.x, clip.y, clip.z + 1, clip.w]
}

/** From a spot as a lens has it to one on its picture, both ways from 0 to 1. */
export const ontoPicture = (to: Matrix4, projection: Matrix4, view: Matrix4) => to.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(projection).multiply(view)

import type { Camera, Mesh, Object3D, Scene, WebGLRenderer } from 'three'
import type { Corners } from './corners'
import type { Mirror } from './mirror'

/** From farther off than this, in metres, nobody can make out a corner that is a little darker, nor anything in the water. */
export const FAR_OFF = 1200

interface Drawn { scene: Scene; meshes: readonly Mesh[]; /** What casts no shade of its own. */ others: readonly Object3D[]; corners: Corners | null; mirror: Mirror | null; /** Waters that are true mirrors: see light/mirror.ts. They say themselves from how far off. */ lakes?: readonly Mirror[] }

/** One picture of a place, with what has to be drawn before it: what its water mirrors, and then how dark its corners are. `left` is how many metres the camera is from it. */
export function drawPicture(gl: WebGLRenderer, { scene, meshes, others, corners, mirror, lakes = [] }: Drawn, camera: Camera, left: number) {
  const near = left <= FAR_OFF
  // what has been found so far is for another camera than the one in the water, or for none
  corners?.clear()
  if (near && mirror?.isSeen(meshes, camera)) mirror.draw(gl, scene, meshes, camera)
  for (const lake of lakes) if (lake.isSeen(meshes, camera)) lake.draw(gl, scene, meshes, camera)
  if (near) corners?.find(gl, scene, meshes, camera, others)
  gl.render(scene, camera)
}

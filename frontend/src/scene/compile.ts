import type { Camera, Object3D, WebGLRenderer, WebGLRenderTarget } from 'three'

export const nextTask = () => new Promise(resolve => setTimeout(resolve))

/**
 * Prepares the shaders for everything in a scene without holding up the page. They differ between the screen and a render
 * target, so say which it will be drawn to.
 */
export function compileFor(target: WebGLRenderTarget | null, gl: WebGLRenderer, scene: Object3D, camera: Camera) {
  const before = gl.getRenderTarget()
  gl.setRenderTarget(target)
  const compiled = gl.compileAsync(scene, camera)
  gl.setRenderTarget(before)
  return compiled
}

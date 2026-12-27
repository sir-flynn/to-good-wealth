import { type Camera, type Object3D, type Scene, type WebGLRenderer, WebGLRenderTarget } from 'three'

/** Stands in for whichever render target something will be drawn to. */
export const elsewhere = new WebGLRenderTarget(1, 1)

export const nextTask = () => new Promise(resolve => setTimeout(resolve))

/**
 * Prepares the shaders for everything in a scene without holding up the page. They differ between the screen and a render
 * target, so say which it will be drawn to. Something on its own also needs the scene whose lights it will join.
 */
export function compileFor(target: WebGLRenderTarget | null, gl: WebGLRenderer, what: Object3D, camera: Camera, joins: Scene | null = null) {
  const before = gl.getRenderTarget()
  gl.setRenderTarget(target)
  const compiled = gl.compileAsync(what, camera, joins)
  gl.setRenderTarget(before)
  return compiled
}

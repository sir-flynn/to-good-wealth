import type { WebGLRenderTarget } from 'three'
import type { Pass } from 'three/addons/postprocessing/Pass.js'

/** Makes a pass start from this picture instead of the composer's own buffer. */
export function feed<T extends Pass>(pass: T, picture: WebGLRenderTarget): T {
  const draw = pass.render.bind(pass)
  pass.render = (renderer, write, _read, delta, masked) => draw(renderer, write, picture, delta, masked)
  return pass
}

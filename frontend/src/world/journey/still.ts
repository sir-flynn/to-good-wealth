import { FramebufferTexture, LinearFilter, Vector2, type WebGLRenderer } from 'three'
import type { Shown } from '../../scene/stage/Showing'

const size = new Vector2()

/** Keeps what is on the canvas just now, so that it can fade into whatever comes next. Only while a picture is being drawn: afterwards the browser has taken it. */
export function keepStill(gl: WebGLRenderer): Shown & { dispose(): void } {
  const { x: width, y: height } = gl.getDrawingBufferSize(size)
  const texture = new FramebufferTexture(width, height)
  texture.minFilter = texture.magFilter = LinearFilter
  gl.setRenderTarget(null)
  gl.copyFramebufferToTexture(texture)
  return { target: { texture, width, height }, width, height, dispose: () => texture.dispose() }
}

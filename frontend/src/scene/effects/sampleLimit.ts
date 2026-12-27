import type { WebGLRenderer } from 'three'

/** Asked of the very format the scene is drawn in: some graphics cards smooth it with fewer samples than others. */
export function mostSamples(gl: WebGLRenderer): number {
  const context = gl.getContext() as WebGL2RenderingContext
  const counts = context.getInternalformatParameter(context.RENDERBUFFER, context.RGBA16F, context.SAMPLES) as Int32Array | null
  return Math.min(gl.capabilities.maxSamples, counts?.[0] ?? 0)
}

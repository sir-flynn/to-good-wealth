import type { WebGLRenderer } from 'three'
import { nextTask } from './compile'

/**
 * Has three look up what each shader takes, for which it waits on the graphics card, here rather than all in the first frame.
 * Three may throw a shader away while others are being met. Asking after one that has gone is an error, which Safari reports.
 */
export async function meetShaders(gl: WebGLRenderer, wanted: () => boolean) {
  for (const program of [...(gl.info.programs ?? [])]) {
    if (!wanted()) return
    if (!program.program) continue
    program.getUniforms()
    await nextTask()
  }
}

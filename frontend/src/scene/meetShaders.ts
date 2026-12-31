import type { WebGLRenderer } from 'three'
import { nextTask } from './compile'

/**
 * Has three look up what each shader takes, for which it waits on the graphics card, here rather than all in the first frame.
 * Three may throw a shader away while others are being met. Asking after one that has gone is an error, which Safari reports.
 * Those in `met` were seen to earlier, and cost no time again.
 */
export async function meetShaders(gl: WebGLRenderer, wanted: () => boolean, met: ReadonlySet<unknown> = new Set()) {
  for (const program of [...(gl.info.programs ?? [])]) {
    if (!wanted()) return
    if (!program.program || met.has(program)) continue
    program.getUniforms()
    await nextTask()
  }
}

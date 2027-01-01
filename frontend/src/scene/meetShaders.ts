import type { WebGLRenderer } from 'three'
import { PATIENCE_MS, patience } from './patience'

const LOOK_AGAIN_MS = 10

interface Program { program?: unknown; isReady(): boolean; getUniforms(): unknown }

/**
 * Has three look up what each shader takes, here rather than all in the first frame. That waits on the graphics card, and for seconds if the
 * shader is not ready, which may be one that somebody else has only just asked for. So each is left until the card says that it is.
 * Three may throw a shader away while others are being met. Asking after one that has gone is an error, which Safari reports.
 * Those in `met` were seen to earlier, and cost no time again. One that is never ready is left to whoever draws with it.
 */
export async function meetShaders(gl: WebGLRenderer, wanted: () => boolean, met: ReadonlySet<unknown> = new Set()) {
  const waiting = ((gl.info.programs ?? []) as unknown as Program[]).filter((program) => !met.has(program))
  const goesOn = patience(gl, PATIENCE_MS, wanted)
  while (waiting.length && goesOn()) {
    const next = waiting.findIndex((each) => !each.program || each.isReady())
    if (next >= 0) {
      const [each] = waiting.splice(next, 1)
      if (each.program) each.getUniforms()
    }
    await new Promise((resolve) => setTimeout(resolve, next < 0 ? LOOK_AGAIN_MS : 0))
  }
}

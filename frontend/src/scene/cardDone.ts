import type { WebGLRenderer } from 'three'
import { nextTask } from './compile'

/** How long to wait for the graphics card to have done what it was given, which for a slow one is a whole picture. It may also have given up. */
const PATIENCE_MS = 2000

/** What draws the board, for whoever needs the card beside it: one card serves the whole page, and makes everybody wait for the picture. */
export const board: { gl: Pick<WebGLRenderer, 'getContext'> | null } = { gl: null }

/** Waits until the graphics card has done all it was given, without holding up the page. Any question put to it before then would do that. */
export async function cardDone(renderer: Pick<WebGLRenderer, 'getContext'>) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!sync) return
  gl.flush()
  const until = performance.now() + PATIENCE_MS
  do await nextTask()
  while (performance.now() < until && gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED)
  gl.deleteSync(sync)
}

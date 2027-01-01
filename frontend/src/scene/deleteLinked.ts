import type { WebGLRenderer } from 'three'

const LOOK_AGAIN_MS = 50
/** A card that says nothing for so long never will. */
const MOST_MS = 60_000

/**
 * Keeps a shader that nobody wants any more until the card has finished it. Deleted before that, as when a level is left again at once, it has
 * the browser wait for it, and no picture of any page is shown until then. Call it before anything is drawn.
 */
export function deleteOnlyLinked(gl: Pick<WebGLRenderer, 'getContext'>) {
  const card = gl.getContext()
  const extension = card.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null
  if (!extension) return
  const { deleteProgram } = card
  card.deleteProgram = (program) => {
    const until = performance.now() + MOST_MS
    const look = () => {
      // null once the card has given up, and then there is nothing to wait for
      if (program && performance.now() < until && card.getProgramParameter(program, extension.COMPLETION_STATUS_KHR) === false) setTimeout(look, LOOK_AGAIN_MS)
      else deleteProgram.call(card, program)
    }
    look()
  }
}

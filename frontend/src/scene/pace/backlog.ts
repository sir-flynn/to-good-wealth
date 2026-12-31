/** Pictures the graphics card may still be drawing when another is asked for. */
const MOST = 3
/** A fence this old has been forgotten, as when the card has given up. */
const FORGOTTEN_MS = 400

interface Fence { sync: WebGLSync; at: number }

/**
 * Keeps a page from asking for pictures faster than the graphics card can draw them. A browser lets them pile up, all goes well for a second,
 * and then the page stands still for as long as it takes to catch up. With this a card that is behind draws fewer pictures, evenly.
 */
export class Backlog {
  private gl: WebGL2RenderingContext | null = null
  private readonly fences: Fence[] = []

  /** Keeps count from now on. Returns how to stop. */
  watch(gl: WebGL2RenderingContext): () => void {
    this.gl = gl
    return () => {
      for (const { sync } of this.fences.splice(0)) gl.deleteSync(sync)
      if (this.gl === gl) this.gl = null
    }
  }

  /** Whether the next picture had better wait for another refresh of the screen. */
  full(now: number): boolean {
    const { gl, fences } = this
    if (!gl) return false
    while (fences.length && (now - fences[0].at > FORGOTTEN_MS || gl.getSyncParameter(fences[0].sync, gl.SYNC_STATUS) === gl.SIGNALED)) gl.deleteSync(fences.shift()!.sync)
    return fences.length >= MOST
  }

  /** A picture has just been asked for. */
  drew(now: number) {
    const { gl } = this
    const sync = gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!gl || !sync) return
    gl.flush() // or the card may not hear of the fence until the next picture
    this.fences.push({ sync, at: now })
  }
}

export const backlog = new Backlog()

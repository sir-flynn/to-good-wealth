import type { WebGLRenderer } from 'three'

/** Something that draws the whole picture in place of the board, such as a journey. */
export interface Act {
  /** Called once for each picture. `drawBoard` puts the board on the canvas with its finishing passes, and need not be called. */
  draw(gl: WebGLRenderer, delta: number, drawBoard: (delta: number) => void): void
  /** It failed while drawing and has been taken off, so whatever else it had set going should stop. */
  dropped?(): void
}

/** Decides what is drawn: the board, or the one act that has taken the stage. */
export class Stage {
  private readonly acts: Act[] = []
  private shown = true

  /** False while an act draws without the board, whose own mirror, shadows and sky light may then rest. */
  get boardShown() { return this.shown }

  /** From the next picture on this act draws. The newest one has the stage, and the one before gets it back. Returns how to leave. */
  take(act: Act): () => void {
    this.acts.push(act)
    return () => this.leave(act)
  }

  paint(gl: WebGLRenderer, delta: number, drawBoard: (delta: number) => void) {
    const act = this.acts.at(-1)
    if (!act) return drawBoard(delta)
    const { toneMapping, toneMappingExposure, autoClear } = gl
    const asTheBoardIs = () => {
      Object.assign(gl, { toneMapping, toneMappingExposure, autoClear })
      gl.setRenderTarget(null)
    }
    let boardDrawn = false
    try {
      act.draw(gl, delta, seconds => {
        asTheBoardIs()
        drawBoard(seconds)
        boardDrawn = true
      })
      this.shown = boardDrawn
    } catch (error) {
      console.error('Taken off the stage:', error)
      this.leave(act)
      asTheBoardIs()
      this.shown = true
      drawBoard(delta)
      act.dropped?.()
    } finally {
      asTheBoardIs()
    }
  }

  private leave(act: Act) {
    const at = this.acts.indexOf(act)
    if (at >= 0) this.acts.splice(at, 1)
    if (!this.acts.length) this.shown = true
  }
}

export const stage = new Stage()

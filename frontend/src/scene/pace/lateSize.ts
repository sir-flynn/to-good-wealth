import type { WebGLRenderer } from 'three'

type Sized = Pick<WebGLRenderer, 'setSize' | 'setPixelRatio' | 'getPixelRatio' | 'setDrawingBufferSize' | 'domElement'>

/**
 * A canvas is wiped by any change of its size, and stays empty until the next picture. That may be seconds away: while the shaders of another
 * level are made ready, while the graphics card is behind, or because it was a picture that found the size to be wrong. So the renderer only
 * takes note of a new size, and gets it just before a picture is drawn. Until then the last one is stretched to fit the page.
 */
export function lateSize(gl: Sized) {
  const { setSize, setPixelRatio } = gl
  let ratio = gl.getPixelRatio()
  let size: [width: number, height: number] | null = null
  gl.setPixelRatio = to => { ratio = to }
  gl.setSize = (width, height, updateStyle = true) => {
    size = [width, height]
    if (updateStyle) Object.assign(gl.domElement.style, { width: `${width}px`, height: `${height}px` })
  }
  /** Call it only when a picture is drawn straight after. */
  const settle = () => {
    if (size) gl.setDrawingBufferSize(...size, ratio)
    size = null
  }
  return {
    settle,
    end() {
      settle()
      Object.assign(gl, { setSize, setPixelRatio })
    },
  }
}

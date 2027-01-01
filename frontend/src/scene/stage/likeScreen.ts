import { SRGBColorSpace, UnsignedByteType, WebGLRenderTarget } from 'three'

const SAMPLES = 4

/**
 * A target that holds, dot for dot, what the screen would show: tone and screen colours are applied by each material's own shader,
 * so the shaders prepared for the screen serve it too, and whatever is blended is blended in screen colours.
 *
 * It is made once at the largest size wanted. While the picture moves it can be drawn smaller, into its bottom left corner.
 */
export class LikeScreen {
  readonly target: WebGLRenderTarget

  constructor(width: number, height: number, samples = SAMPLES) {
    this.target = new WebGLRenderTarget(width, height, { type: UnsignedByteType, samples, resolveDepthBuffer: false })
    this.target.texture.colorSpace = SRGBColorSpace
    this.target.texture.internalFormat = 'RGBA8' // three would otherwise make two formats that do not match, which the card refuses
    // An inner flag of three's, for headsets: it draws to this as it draws to the screen. tools/stage.mjs notices if that changes.
    Object.assign(this.target, { isXRRenderTarget: true, scissorTest: true })
  }

  /** How much is being drawn into, in dots. */
  get width() { return this.target.viewport.z }
  get height() { return this.target.viewport.w }

  /** Draws into this many dots from now on. More than there are is as many as there are. */
  use(width: number, height: number) {
    const [w, h] = [Math.min(this.target.width, Math.max(1, Math.round(width))), Math.min(this.target.height, Math.max(1, Math.round(height)))]
    this.target.viewport.set(0, 0, w, h)
    this.target.scissor.set(0, 0, w, h)
  }

  /** For a window that has changed its size. It is all in use again afterwards. */
  setSize(width: number, height: number) {
    this.target.setSize(width, height)
    this.use(width, height)
  }

  dispose() { this.target.dispose() }
}

import { HalfFloatType, type Texture, Vector2, type WebGLRenderer, WebGLRenderTarget } from 'three'
import { type FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'
import { GATHER, SHARPEN } from './crispShaders'
import { disposeQuad, screenQuad } from './screenQuad'

const SHARPNESS = 0.35

const picture = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false })

/** Brings a picture drawn larger than the screen down to its size and sharpens it, in targets of its own at that smaller size. */
export class CrispPass extends Pass {
  readonly target = picture()
  private readonly gathered = picture()
  private readonly source: { value: Texture | null } = { value: null }
  private readonly sourceSize = { value: new Vector2() }
  private readonly size = { value: new Vector2() }
  private readonly gather: FullScreenQuad
  private readonly sharpen: FullScreenQuad

  constructor() {
    super()
    this.needsSwap = false
    this.gather = screenQuad(GATHER, { source: this.source, sourceSize: this.sourceSize, size: this.size })
    this.sharpen = screenQuad(SHARPEN, { source: { value: this.gathered.texture }, sharpness: { value: SHARPNESS } })
  }

  override setSize(width: number, height: number) {
    this.sourceSize.value.set(width, height)
  }

  /** The size of the canvas, which the composer does not know. */
  setScreen(width: number, height: number) {
    this.size.value.set(width, height)
    this.gathered.setSize(width, height)
    this.target.setSize(width, height)
  }

  override render(renderer: WebGLRenderer, _write: WebGLRenderTarget, read: WebGLRenderTarget) {
    this.source.value = read.texture
    renderer.setRenderTarget(this.gathered)
    this.gather.render(renderer)
    renderer.setRenderTarget(this.target)
    this.sharpen.render(renderer)
  }

  override dispose() {
    this.gathered.dispose()
    this.target.dispose()
    for (const quad of [this.gather, this.sharpen]) disposeQuad(quad)
  }
}

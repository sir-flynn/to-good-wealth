import { type Camera, DepthTexture, HalfFloatType, type Scene, UnsignedIntType, type WebGLRenderer, WebGLRenderTarget } from 'three'
import { Pass } from 'three/addons/postprocessing/Pass.js'
import { samplesFor, USUAL_SAMPLES } from '../../settings/resolution'

/** Draws the scene into a smoothed target of its own, so the composer's two buffers need neither samples nor depth. */
export class ScenePass extends Pass {
  readonly target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: USUAL_SAMPLES })

  /** With `mostSamples`, edges are smoothed as finely as the size of the picture allows. */
  constructor(private readonly scene: Scene, private readonly camera: Camera, withDepth: boolean, private readonly mostSamples?: number) {
    super()
    this.needsSwap = false
    if (withDepth) this.target.depthTexture = new DepthTexture(1, 1, UnsignedIntType)
  }

  override setSize(width: number, height: number) {
    if (this.mostSamples !== undefined) {
      const samples = samplesFor(width, height, this.mostSamples)
      if (samples !== this.target.samples) this.target.dispose() // made again, with the new number, when next drawn to
      this.target.samples = samples
    }
    this.target.setSize(width, height)
  }

  override render(renderer: WebGLRenderer) {
    renderer.setRenderTarget(this.target)
    renderer.clear()
    renderer.render(this.scene, this.camera)
  }

  override dispose() {
    this.target.depthTexture?.dispose()
    this.target.dispose()
  }
}

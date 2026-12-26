import { type Camera, DepthTexture, HalfFloatType, type Scene, UnsignedIntType, type WebGLRenderer, WebGLRenderTarget } from 'three'
import { Pass } from 'three/addons/postprocessing/Pass.js'

const SAMPLES = 4

/** Draws the scene into a smoothed target of its own, so the composer's two buffers need neither samples nor depth. */
export class ScenePass extends Pass {
  readonly target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: SAMPLES })

  constructor(private readonly scene: Scene, private readonly camera: Camera, withDepth: boolean) {
    super()
    this.needsSwap = false
    if (withDepth) this.target.depthTexture = new DepthTexture(1, 1, UnsignedIntType)
  }

  override setSize(width: number, height: number) {
    this.target.setSize(width, height)
  }

  override render(renderer: WebGLRenderer) {
    renderer.setRenderTarget(this.target)
    renderer.clear()
    renderer.render(this.scene, this.camera)
  }

  /** Makes the first finishing pass start from this picture instead of the composer's own buffer. */
  feed<T extends Pass>(pass: T): T {
    const draw = pass.render.bind(pass)
    pass.render = (renderer, write, _read, delta, masked) => draw(renderer, write, this.target, delta, masked)
    return pass
  }

  override dispose() {
    this.target.depthTexture?.dispose()
    this.target.dispose()
  }
}

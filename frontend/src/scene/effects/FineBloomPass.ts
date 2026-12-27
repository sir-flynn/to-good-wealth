import { AdditiveBlending, HalfFloatType, type Texture, Vector2, type WebGLRenderer, WebGLRenderTarget } from 'three'
import { type FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'
import { BRIGHT, HALVE, SPREAD } from './fineBloomShaders'
import { disposeQuad, screenQuad } from './screenQuad'

/** Counted from a fixed height, so that the glow is as wide in the picture whatever the resolution. */
const FINEST_HEIGHT = 720
const SIZES = 7
const STRENGTH = 0.13

/** The glow round lamps, made by halving their light step by step and gathering it back up again. */
export class FineBloomPass extends Pass {
  private readonly steps = Array.from({ length: SIZES }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }))
  private readonly bright: FullScreenQuad
  private readonly halve: FullScreenQuad
  private readonly spread: FullScreenQuad
  private readonly source: { value: Texture | null } = { value: null }
  private readonly texel = { value: new Vector2() }
  private readonly strength = { value: 1 }

  constructor(threshold: number) {
    super()
    this.needsSwap = false
    const shared = { source: this.source, texel: this.texel }
    this.bright = screenQuad(BRIGHT, { ...shared, threshold: { value: threshold } })
    this.halve = screenQuad(HALVE, shared)
    this.spread = screenQuad(SPREAD, { ...shared, strength: this.strength }, { blending: AdditiveBlending, transparent: true })
  }

  override setSize(width: number, height: number) {
    const finest = Math.min(0.5, FINEST_HEIGHT / height)
    this.steps.forEach((step, i) => step.setSize(Math.max(1, Math.round((width * finest) / 2 ** i)), Math.max(1, Math.round((height * finest) / 2 ** i))))
  }

  override render(renderer: WebGLRenderer, _write: WebGLRenderTarget, read: WebGLRenderTarget) {
    const { steps } = this
    const { autoClear } = renderer
    renderer.autoClear = false // light is added to what is already there
    this.draw(renderer, this.bright, read, steps[0], steps[0])
    for (let i = 1; i < SIZES; i++) this.draw(renderer, this.halve, steps[i - 1], steps[i], steps[i])
    this.strength.value = 1
    for (let i = SIZES - 1; i > 0; i--) this.draw(renderer, this.spread, steps[i], steps[i - 1], steps[i])
    this.strength.value = STRENGTH
    this.draw(renderer, this.spread, steps[0], read, steps[0])
    renderer.autoClear = autoClear
  }

  /** `grid` is the picture whose pixels the taps are spaced by: always the smaller of the two. */
  private draw(renderer: WebGLRenderer, quad: FullScreenQuad, from: WebGLRenderTarget, to: WebGLRenderTarget, grid: WebGLRenderTarget) {
    this.source.value = from.texture
    this.texel.value.set(1 / grid.width, 1 / grid.height)
    renderer.setRenderTarget(to)
    quad.render(renderer)
  }

  override dispose() {
    this.steps.forEach(step => step.dispose())
    for (const quad of [this.bright, this.halve, this.spread]) disposeQuad(quad)
  }
}

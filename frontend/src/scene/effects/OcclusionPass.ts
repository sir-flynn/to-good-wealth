import { type DepthTexture, type PerspectiveCamera, Vector2, Vector4, type WebGLRenderer, WebGLRenderTarget } from 'three'
import { type FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'
import type { Preset } from '../../settings/quality'
import { FINE_OCCLUSION } from './fineOcclusionShader'
import { FINE_MIX, MIX, OCCLUSION, SMOOTH } from './occlusionShaders'
import { disposeQuad, screenQuad } from './screenQuad'

/** How far shade reaches, and how it is worked out and laid over the picture. */
const KINDS = {
  soft: { radius: 0.42, shader: OCCLUSION, mix: MIX },
  fine: { radius: 0.9, shader: FINE_OCCLUSION, mix: FINE_MIX },
}

/** Soft contact shade where stone meets stone, worked out from the depth of the picture. */
export class OcclusionPass extends Pass {
  /** The size of the shade beside that of the picture, wanted before `setSize`. Never more than the canvas shows: twice that costs four times as much and looks the same. */
  scale = 0.5
  private readonly shade = new WebGLRenderTarget(1, 1)
  private readonly spare = new WebGLRenderTarget(1, 1)
  private readonly depth: { value: DepthTexture | null } = { value: null }
  private readonly lake = { value: new Vector4() }
  private readonly occlude: FullScreenQuad
  private readonly smooth: FullScreenQuad
  private readonly mix: FullScreenQuad
  private readonly uniforms

  constructor(private readonly camera: PerspectiveCamera, kind: Exclude<Preset['ao'], false>) {
    super()
    const { radius, shader, mix } = KINDS[kind]
    const lens = {
      tDepth: this.depth, texel: { value: new Vector2() },
      projection: { value: camera.projectionMatrix }, unprojection: { value: camera.projectionMatrixInverse },
    }
    this.uniforms = { texel: lens.texel, source: { value: this.shade.texture }, step: { value: new Vector2() }, picture: { value: this.shade.texture } }
    this.occlude = screenQuad(shader, { ...lens, radius: { value: radius }, lake: this.lake })
    this.smooth = screenQuad(SMOOTH, { ...lens, source: this.uniforms.source, step: this.uniforms.step })
    this.mix = screenQuad(mix, { ...lens, shade: { value: this.shade.texture }, picture: this.uniforms.picture })
  }

  override setSize(width: number, height: number) {
    const w = Math.max(1, Math.round(width * this.scale))
    const h = Math.max(1, Math.round(height * this.scale))
    this.shade.setSize(w, h)
    this.spare.setSize(w, h)
    this.uniforms.texel.value.set(1 / w, 1 / h)
  }

  override render(renderer: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget) {
    const { source, step, picture, texel } = this.uniforms
    this.depth.value = read.depthTexture
    const { matrixWorldInverse: { elements: e }, matrixWorld } = this.camera
    this.lake.value.set(e[4], e[5], e[6], matrixWorld.elements[13])
    renderer.setRenderTarget(this.shade)
    this.occlude.render(renderer)
    for (const [from, to, x, y] of [[this.shade, this.spare, texel.value.x, 0], [this.spare, this.shade, 0, texel.value.y]] as const) {
      source.value = from.texture
      step.value.set(x, y)
      renderer.setRenderTarget(to)
      this.smooth.render(renderer)
    }
    picture.value = read.texture
    renderer.setRenderTarget(this.renderToScreen ? null : write)
    this.mix.render(renderer)
  }

  override dispose() {
    this.shade.dispose()
    this.spare.dispose()
    for (const quad of [this.occlude, this.smooth, this.mix]) disposeQuad(quad)
  }
}

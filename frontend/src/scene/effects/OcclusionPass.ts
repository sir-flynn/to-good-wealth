import { type DepthTexture, type PerspectiveCamera, ShaderMaterial, Vector2, type WebGLRenderer, WebGLRenderTarget } from 'three'
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'
import { MIX, OCCLUSION, SMOOTH, VERTEX } from './occlusionShaders'

const RADIUS = 0.42
const SCALE = 0.5

const quad = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']) =>
  new FullScreenQuad(new ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false }))

/** Soft contact shade where stone meets stone, worked out from the depth of the picture at half size. */
export class OcclusionPass extends Pass {
  private readonly shade = new WebGLRenderTarget(1, 1)
  private readonly spare = new WebGLRenderTarget(1, 1)
  private readonly depth: { value: DepthTexture | null } = { value: null }
  private readonly occlude: FullScreenQuad
  private readonly smooth: FullScreenQuad
  private readonly mix: FullScreenQuad
  private readonly uniforms

  constructor(camera: PerspectiveCamera) {
    super()
    const lens = {
      tDepth: this.depth, texel: { value: new Vector2() },
      projection: { value: camera.projectionMatrix }, unprojection: { value: camera.projectionMatrixInverse },
    }
    this.uniforms = { texel: lens.texel, source: { value: this.shade.texture }, step: { value: new Vector2() }, picture: { value: this.shade.texture } }
    this.occlude = quad(OCCLUSION, { ...lens, radius: { value: RADIUS } })
    this.smooth = quad(SMOOTH, { ...lens, source: this.uniforms.source, step: this.uniforms.step })
    this.mix = quad(MIX, { shade: { value: this.shade.texture }, picture: this.uniforms.picture })
  }

  override setSize(width: number, height: number) {
    const w = Math.max(1, Math.round(width * SCALE))
    const h = Math.max(1, Math.round(height * SCALE))
    this.shade.setSize(w, h)
    this.spare.setSize(w, h)
    this.uniforms.texel.value.set(1 / w, 1 / h)
  }

  override render(renderer: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget) {
    const { source, step, picture, texel } = this.uniforms
    this.depth.value = read.depthTexture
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
    for (const pass of [this.occlude, this.smooth, this.mix]) {
      pass.material.dispose()
      pass.dispose()
    }
  }
}

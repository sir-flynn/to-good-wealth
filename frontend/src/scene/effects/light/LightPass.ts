import {
  CustomBlending, FloatType, HalfFloatType, LinearMipmapLinearFilter, NearestFilter, OneFactor, type PerspectiveCamera, ShaderMaterial, type Texture, Vector2, type WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'
import { uniforms } from '../../../environment/atmosphere'
import { BOUNCE } from './bounceShader'
import { LAY, SPREAD } from './finishShaders'
import { HAZE } from './hazeShader'
import { createHazeUniforms, updateHaze } from './hazeUniforms'
import { FLAT_VERTEX, SURFACES } from './viewShader'
import { WET } from './wetShader'

const SCALE = 0.5
/** Light is soft, so on a very fine picture there is nothing to gain from working it out any finer than this. */
const MOST_ROWS = 640
/** How far light carries from one surface to the next, in the terrace's units. */
const REACH = 2.4

const quad = (fragmentShader: string, values: ShaderMaterial['uniforms']) =>
  new FullScreenQuad(new ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader, uniforms: values, depthTest: false, depthWrite: false }))
const half = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false })

/** Light between surfaces and light in the air, both worked out at half size and laid over the picture. */
export class LightPass extends Pass {
  private readonly seen = new WebGLRenderTarget(1, 1, { type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false })
  private readonly small = new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false })
  private readonly bounced = half()
  private readonly air = half()
  private readonly spare = half()
  private readonly weather = createHazeUniforms()
  private readonly shared
  private readonly shrink: FullScreenQuad
  private readonly surfaces: FullScreenQuad
  private readonly bounce: FullScreenQuad
  private readonly haze: FullScreenQuad
  private readonly wet: FullScreenQuad
  private readonly spread: FullScreenQuad
  private readonly lay: FullScreenQuad

  /** `scene` is the target the scene was drawn to, for its depth. */
  constructor(private readonly camera: PerspectiveCamera, private readonly scene: WebGLRenderTarget) {
    super()
    const lens = { projection: { value: camera.projectionMatrix }, unprojection: { value: camera.projectionMatrixInverse }, surfaces: { value: this.seen.texture } }
    this.shared = {
      depth: { value: null as Texture | null }, picture: { value: null as Texture | null }, texel: { value: new Vector2() },
      source: { value: null as Texture | null }, step_: { value: new Vector2() }, sizes: { value: 0 },
    }
    const { depth, picture, texel, source, step_, sizes } = this.shared
    this.shrink = quad('varying vec2 vUv; uniform sampler2D picture; void main() { gl_FragColor = texture2D(picture, vUv); }', { picture })
    this.surfaces = quad(SURFACES, { ...lens, depth, texel })
    this.bounce = quad(BOUNCE, { ...lens, picture: { value: this.small.texture }, reach: { value: REACH }, sizes })
    this.haze = quad(HAZE, { ...lens, ...this.weather })
    this.wet = quad(WET, { ...lens, picture: { value: this.small.texture }, toWorld: this.weather.toWorld, rain: uniforms.rain })
    Object.assign(this.wet.material, { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor })
    this.spread = quad(SPREAD, { ...lens, source, step_ })
    this.lay = quad(LAY, { ...lens, depth, picture, texel, bounce: { value: this.bounced.texture }, haze: { value: this.air.texture } })
  }

  override setSize(width: number, height: number) {
    const scale = Math.min(SCALE, MOST_ROWS / height)
    const w = Math.max(1, Math.round(width * scale))
    const h = Math.max(1, Math.round(height * scale))
    for (const target of [this.seen, this.small, this.bounced, this.air, this.spare]) target.setSize(w, h)
    this.shared.texel.value.set(1 / w, 1 / h)
    // the further out a tap, the coarser the copy of the picture it reads
    this.shared.sizes.value = Math.log2(h) - 5
  }

  override render(renderer: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget) {
    const { depth, picture } = this.shared
    const draw = (step: FullScreenQuad, target: WebGLRenderTarget | null) => {
      renderer.setRenderTarget(target)
      step.render(renderer)
    }
    depth.value = this.scene.depthTexture
    picture.value = read.texture
    updateHaze(this.weather, this.camera)
    draw(this.shrink, this.small)
    draw(this.surfaces, this.seen)
    draw(this.bounce, this.bounced)
    draw(this.haze, this.air)
    if (uniforms.rain.value > 0.01) {
      const { autoClear } = renderer
      renderer.autoClear = false
      draw(this.wet, this.air)
      renderer.autoClear = autoClear
    }
    for (const target of [this.bounced, this.air]) this.soften(target, draw)
    draw(this.lay, this.renderToScreen ? null : write)
  }

  private soften(target: WebGLRenderTarget, draw: (step: FullScreenQuad, target: WebGLRenderTarget) => void) {
    const { source, step_, texel } = this.shared
    source.value = target.texture
    step_.value.set(texel.value.x, 0)
    draw(this.spread, this.spare)
    source.value = this.spare.texture
    step_.value.set(0, texel.value.y)
    draw(this.spread, target)
  }

  override dispose() {
    for (const target of [this.seen, this.small, this.bounced, this.air, this.spare]) target.dispose()
    for (const step of [this.shrink, this.surfaces, this.bounce, this.haze, this.wet, this.spread, this.lay]) {
      step.material.dispose()
      step.dispose()
    }
  }
}

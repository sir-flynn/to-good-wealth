import { AddEquation, CustomBlending, NoBlending, OneFactor, OneMinusSrcAlphaFactor, type Texture, Vector4, type WebGLRenderer } from 'three'
import { disposeQuad, screenQuad } from '../effects/screenQuad'
import type { LikeScreen } from './likeScreen'

/** Reads the part of a target that is in use, never the dots just outside it, which are left from a larger picture. */
const READ = 'vec4 read(sampler2D t, vec4 part) { return texture2D(t, clamp(vUv * part.xy, part.zw, part.xy - part.zw)); }'
const HEAD = `varying vec2 vUv; ${READ} uniform sampler2D over; uniform vec4 overPart; uniform float share;`
const LAY = `${HEAD} void main() { gl_FragColor = read(over, overPart) * share; }`
const MIX = `${HEAD} uniform sampler2D under; uniform vec4 underPart;
  void main() { vec4 o = read(over, overPart) * share; gl_FragColor = vec4(read(under, underPart).rgb * (1. - o.a) + o.rgb, 1.); }`

interface Source { picture: { value: Texture | null }; part: { value: Vector4 } }
const source = (): Source => ({ picture: { value: null }, part: { value: new Vector4() } })

function point(from: Source, { target, width, height }: LikeScreen) {
  from.picture.value = target.texture
  from.part.value.set(width / target.width, height / target.height, 0.5 / target.width, 0.5 / target.height)
}

/** Puts what is in a target on the canvas, at whatever size the canvas is. Colours are already the screen's, so nothing is done to them. */
export class Showing {
  private readonly under = source()
  private readonly over = source()
  private readonly share = { value: 0 }
  private readonly uniforms = { over: this.over.picture, overPart: this.over.part, share: this.share }
  private readonly mixing = screenQuad(MIX, { ...this.uniforms, under: this.under.picture, underPart: this.under.part }, { blending: NoBlending })
  private readonly laying = screenQuad(LAY, this.uniforms, {
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, transparent: true,
  })

  /** Fills the canvas with one picture, or with a share, 0 to 1, of a second laid over it. The second may be clear in places. */
  fill(gl: WebGLRenderer, picture: LikeScreen, over = picture, share = 0) {
    point(this.under, picture)
    this.draw(gl, this.mixing, over, share)
  }

  /** Lays a share, 0 to 1, of a picture over what is on the canvas already. */
  lay(gl: WebGLRenderer, over: LikeScreen, share: number) {
    this.draw(gl, this.laying, over, share)
  }

  private draw(gl: WebGLRenderer, quad: ReturnType<typeof screenQuad>, over: LikeScreen, share: number) {
    point(this.over, over)
    this.share.value = share
    const { autoClear } = gl
    gl.autoClear = false // it covers every dot, or keeps what is there
    gl.setRenderTarget(null)
    quad.render(gl)
    gl.autoClear = autoClear
  }

  dispose() {
    for (const quad of [this.mixing, this.laying]) disposeQuad(quad)
  }
}

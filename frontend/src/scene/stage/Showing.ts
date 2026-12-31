import { AddEquation, CustomBlending, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, Scene, type Texture, Vector4, type WebGLRenderer } from 'three'
import { compileFor } from '../compile'
import { disposeQuad, screenQuad } from '../effects/screenQuad'

/** A picture in the screen's own colours, of which `width` by `height` dots from the bottom left corner are in use. */
export interface Shown { readonly target: { readonly texture: Texture; readonly width: number; readonly height: number }; readonly width: number; readonly height: number }

/** Reads the part of a target that is in use, never the dots just outside it, which are left from a larger picture. */
const READ = 'vec4 read(sampler2D t, vec4 part) { return texture2D(t, clamp(vUv * part.xy, part.zw, part.xy - part.zw)); }'
const HEAD = `varying vec2 vUv; ${READ} uniform sampler2D over; uniform vec4 overPart; uniform float share;`
const LAY = `${HEAD} void main() { gl_FragColor = read(over, overPart) * share; }`
const MIX = `${HEAD} uniform sampler2D under; uniform vec4 underPart;
  void main() { vec4 o = read(over, overPart) * share; gl_FragColor = vec4(read(under, underPart).rgb * (1. - o.a) + o.rgb, 1.); }`

interface Source { picture: { value: Texture | null }; part: { value: Vector4 } }
const source = (): Source => ({ picture: { value: null }, part: { value: new Vector4() } })

function point(from: Source, { target, width, height }: Shown) {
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

  /** Has the graphics card make its shaders ready, so that the first picture does not wait for them. */
  async prepare(gl: WebGLRenderer) {
    const plane = new PlaneGeometry().deleteAttribute('normal') // like the shape they are drawn on, or three would make others
    const scene = new Scene()
    for (const { material } of [this.mixing, this.laying]) scene.add(new Mesh(plane, material))
    await compileFor(null, gl, scene, new PerspectiveCamera())
    plane.dispose()
  }

  /** Fills the canvas with one picture, or with a share, 0 to 1, of a second laid over it. The second may be clear in places. */
  fill(gl: WebGLRenderer, picture: Shown, over = picture, share = 0) {
    point(this.under, picture)
    this.draw(gl, this.mixing, over, share)
  }

  /** Lays a share, 0 to 1, of a picture over what is on the canvas already. */
  lay(gl: WebGLRenderer, over: Shown, share: number) {
    this.draw(gl, this.laying, over, share)
  }

  private draw(gl: WebGLRenderer, quad: ReturnType<typeof screenQuad>, over: Shown, share: number) {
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

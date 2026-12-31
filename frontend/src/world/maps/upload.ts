import {
  ClampToEdgeWrapping, DataTexture, FloatType, GLSL3, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RedFormat, RepeatWrapping, RGBAFormat,
  RGFormat, ShaderMaterial, Texture, UnsignedByteType, Vector2, WebGLRenderTarget, type IUniform, type PixelFormat, type WebGLRenderer,
} from 'three'
import type { UnpackedMap } from './mapWorker'
import { mapBytes, type MapSizes } from './memory'
import type { PictureName } from './pack'
import { createSheet } from './sheet'
import { canSqueeze, createSqueezer } from './squeeze'

/** One map, ready to be drawn from. */
export interface LoadedMap {
  /** Colours, with water above and lamps below the middle of the fourth channel. */
  look: Texture
  /** Slopes to the east and the north. */
  lie: Texture
  /** Metres above the sea, on a coarse grid. Read it with READ_LAND. */
  land: DataTexture
  /** For the whole world alone. */
  cloud: Texture | null
  /** What it takes on the graphics card. */
  bytes: number
  dispose(): void
}

const AROUND = 4.0075e7 // metres
const POLE_TO_POLE = 2.0037e7

/** GLSL for one height from a coarse grid, read smoothly between its points. */
export const READ_LAND = 'float landAt(highp sampler2D t,vec2 uv){ivec2 s=textureSize(t,0);vec2 p=uv*vec2(s)-.5;p=clamp(p,vec2(0.),vec2(s)-1.001);ivec2 i=ivec2(p);vec2 f=p-vec2(i);return mix(mix(texelFetch(t,i,0).r,texelFetch(t,i+ivec2(1,0),0).r,f.x),mix(texelFetch(t,i+ivec2(0,1),0).r,texelFetch(t,i+ivec2(1,1),0).r,f.x),f.y);}'

const paint = <U extends Record<string, IUniform>>(uniforms: U, fragment: string) => ({
  uniforms,
  material: new ShaderMaterial({
    glslVersion: GLSL3, uniforms, vertexShader: 'out vec2 vQ;void main(){vQ=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `in vec2 vQ;out vec4 o;${fragment}`, depthTest: false, depthWrite: false, toneMapped: false,
  }),
})

/** Room on the card for a picture whose strips are still to come. */
export function roomFor(width: number, height: number): DataTexture {
  const texture = new DataTexture(null, width, height)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.source.dataReady = false
  texture.needsUpdate = true
  return texture
}

function asLand(metres: Float32Array<ArrayBuffer>, width: number, height: number): DataTexture {
  const texture = new DataTexture(metres, width, height, RedFormat, FloatType)
  texture.minFilter = texture.magFilter = NearestFilter
  texture.needsUpdate = true
  return texture
}

const targetOf = (width: number, height: number, format: PixelFormat, world: boolean) => new WebGLRenderTarget(width, height, {
  format, type: UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter,
  wrapS: world ? RepeatWrapping : ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, anisotropy: 8,
})

export interface Uploader {
  /** Hands a map over a little at a time. The pictures it was given are closed, whatever happens. */
  upload(map: UnpackedMap, signal?: AbortSignal): Promise<LoadedMap>
  dispose(): void
}

/** `breathe` lets the page draw a picture between two pieces of work. Tests of cards without block formats turn `squeezed` off. */
export function createUploader(gl: WebGLRenderer, breathe: () => Promise<void>, squeezed = canSqueeze(gl)): Uploader {
  const sheet = createSheet(gl)
  const squeezer = squeezed ? createSqueezer(gl, sheet, breathe) : null
  const none = () => ({ value: null as Texture | null })
  const colour = paint({ c: none(), w: none(), l: none() }, 'uniform sampler2D c,w,l;void main(){vec2 q=vec2(vQ.x,1.-vQ.y);float a=texture(w,q).r,b=texture(l,q).r;o=vec4(texture(c,q).rgb,a>.02?.5+.5*a:.5-.5*b);}')
  const slope = paint({ h: none(), r: none(), span: { value: 0 }, texel: { value: [0, 0] }, metres: { value: [0, 0] }, steep: { value: 1 }, world: { value: 0 } }, `precision highp sampler2D;uniform sampler2D h,r;uniform float span,steep,world;uniform vec2 texel,metres;${READ_LAND}
    float at(vec2 q){return landAt(h,q)+(texture(r,q).r-.50196)*2.*span;}
    void main(){vec2 q=vec2(vQ.x,1.-vQ.y),m=metres;if(world>.5)m.x*=max(.03,cos((q.y-.5)*3.14159265));vec2 s=vec2(at(q+vec2(texel.x,0.))-at(q-vec2(texel.x,0.)),at(q-vec2(0.,texel.y))-at(q+vec2(0.,texel.y)))/(2.*m)*steep;o=vec4(s/sqrt(1.+dot(s,s))*.5+.5,0.,1.);}`)
  const single = paint({ c: none() }, 'uniform sampler2D c;void main(){o=vec4(texture(c,vec2(vQ.x,1.-vQ.y)).r,0.,0.,1.);}')
  let shaders: Promise<unknown> | null = null
  const prepare = () => (shaders ??= Promise.all([...[colour, slope, single].map(({ material }) => sheet.prepare(material)), squeezer?.prepare()]))
  // one at a time: they share the materials above
  let turn: Promise<unknown> = Promise.resolve()

  async function upload({ told, pictures, heights }: UnpackedMap, signal?: AbortSignal): Promise<LoadedMap> {
    const rough: Texture[] = []
    const done: (Texture | WebGLRenderTarget)[] = []
    const next = async () => {
      await breathe()
      signal?.throwIfAborted()
    }
    const hand = async (name: PictureName) => {
      const image = pictures[name]
      if (!image) throw new Error(`The map has no "${name}"`)
      const texture = roomFor(image.width, image.height)
      rough.push(texture)
      let y = 0
      for (const strip of image.strips) {
        await next()
        const piece = new Texture(strip)
        gl.copyTextureToTexture(piece, texture, null, new Vector2(0, y))
        y += strip.height
      }
      return texture
    }
    /** Paints one of the pictures that are kept, and squeezes it where the card can read that. */
    const keep = async (material: ShaderMaterial, width: number, height: number, format: PixelFormat) => {
      await next()
      const target = targetOf(width, height, format, told.level === 0)
      done.push(target)
      sheet.draw(material, target)
      if (!squeezer || format === RedFormat) return target.texture
      await next()
      const packed = await squeezer.squeeze(target, format === RGFormat)
      done.push(packed)
      return packed
    }
    try {
      await prepare()
      signal?.throwIfAborted()
      const { colour: c, relief: r, cloud: k } = pictures
      const land = told.parts.find(({ name }) => name === 'land')
      if (!c || !r || land?.type !== 'heights') throw new Error('The map is not whole')
      const sizes: MapSizes = { colour: [c.width, c.height], relief: [r.width, r.height], land: [land.width, land.height], ...(k && { cloud: [k.width, k.height] }) }
      const bytes = mapBytes(sizes, Boolean(squeezer))

      colour.uniforms.c.value = await hand('colour')
      colour.uniforms.w.value = await hand('water')
      colour.uniforms.l.value = await hand('lights')
      const look = await keep(colour.material, c.width, c.height, RGBAFormat)

      const metres = asLand(heights, land.width, land.height)
      done.push(metres)
      const u = slope.uniforms
      u.r.value = await hand('relief')
      u.h.value = metres
      u.span.value = told.span
      u.texel.value = [1 / r.width, 1 / r.height]
      u.metres.value = told.level ? [2 * told.half / r.width, 2 * told.half / r.width] : [AROUND / r.width, POLE_TO_POLE / r.height]
      u.steep.value = told.steep
      u.world.value = told.level ? 0 : 1
      const lie = await keep(slope.material, r.width, r.height, RGFormat)

      let cloud: Texture | null = null
      if (k) {
        single.uniforms.c.value = await hand('cloud')
        cloud = await keep(single.material, k.width, k.height, RedFormat)
      }
      return { look, lie, land: metres, cloud, bytes, dispose: () => done.forEach((each) => each.dispose()) }
    } catch (error) {
      done.forEach((each) => each.dispose())
      throw error
    } finally {
      rough.forEach((each) => each.dispose())
      Object.values(pictures).forEach(({ strips }) => strips.forEach((strip) => strip.close()))
    }
  }

  return {
    upload(map, signal) {
      const mine = turn.then(() => upload(map, signal))
      turn = mine.catch(() => {})
      return mine
    },
    dispose() {
      squeezer?.dispose()
      sheet.dispose()
      for (const { material } of [colour, slope, single]) material.dispose()
    },
  }
}

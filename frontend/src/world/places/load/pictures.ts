import {
  ClampToEdgeWrapping, DataTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, ShaderMaterial, SRGBColorSpace, UnsignedByteType, Vector2, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from 'three'
import { pictureBytes } from '../../maps/memory'
import { createSheet } from '../../maps/sheet'
import { canSqueezePaintings, createSqueezer } from '../../maps/squeeze'
import { roomFor } from '../../maps/upload'
import type { Dots, Strip } from './pieces'

export interface Painting { picture: Texture; bytes: number; dispose(): void }

/** The leaves, with smaller copies for seeing them from afar. */
export function leafTexture({ width, height, dots }: Dots): DataTexture {
  const texture = new DataTexture(dots, width, height)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Puts a painting of the ground together on the card from its strips, and squeezes it where the card can read that. Where one is clear the maps
 * show through it. Its colours are kept only as strong as it covers, or its edges would turn dark from afar.
 */
export function createHanger(gl: WebGLRenderer, breathe: () => Promise<void>, squeezed = canSqueezePaintings(gl)) {
  const sheet = createSheet(gl)
  const squeezer = squeezed ? createSqueezer(gl, sheet, breathe) : null
  const copy = new ShaderMaterial({
    glslVersion: GLSL3, uniforms: { from: { value: null as Texture | null } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'out vec2 vQ;void main(){vQ=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D from;in vec2 vQ;out vec4 o;void main(){o=texture(from,vQ);o.rgb*=o.a;}',
  })
  let rough: DataTexture | null = null
  return {
    async prepare() { await Promise.all([sheet.prepare(copy), squeezer?.prepare()]) },
    /** Null until the last strip of a painting has come. */
    async hang({ size, y, strip }: Strip): Promise<Painting | null> {
      if (!y) {
        rough?.dispose()
        rough = roomFor(size, size)
        rough.colorSpace = SRGBColorSpace
      }
      if (!rough) throw new Error('A painting did not begin at its top')
      const piece = new DataTexture(strip.dots, strip.width, strip.height)
      piece.colorSpace = SRGBColorSpace
      gl.copyTextureToTexture(piece, rough, null, new Vector2(0, y))
      piece.dispose()
      if (y + strip.height < size) return null
      const target = new WebGLRenderTarget(size, size, {
        type: UnsignedByteType, colorSpace: SRGBColorSpace, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter,
        wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, anisotropy: 8,
      })
      await breathe()
      copy.uniforms.from.value = rough
      sheet.draw(copy, target)
      rough.dispose()
      rough = null
      await breathe()
      if (!squeezer) return { picture: target.texture, bytes: pictureBytes(size, size, 'rgba'), dispose: () => target.dispose() }
      const picture = await squeezer.squeeze(target, false)
      return { picture, bytes: pictureBytes(size, size, 'squeezed'), dispose: () => picture.dispose() }
    },
    dispose() {
      rough?.dispose()
      squeezer?.dispose()
      sheet.dispose()
      copy.dispose()
    },
  }
}

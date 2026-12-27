import { ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, SRGBColorSpace, Texture } from 'three'

const loader = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })

interface Use {
  colour?: boolean
  tiles?: boolean
  anisotropy?: number
  /** Only one value matters, as for a height, so the graphics card need not hold four. */
  single?: boolean
}

/** Decoded away from the main thread, so the page stays responsive while the board gets ready. */
export async function loadTexture(url: string, { colour = false, tiles = false, anisotropy = 8, single = false }: Use = {}): Promise<Texture> {
  const texture = new Texture(await loader.loadAsync(url))
  texture.flipY = false // turned the right way up while decoding
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = anisotropy
  if (tiles) texture.wrapS = texture.wrapT = RepeatWrapping
  if (single) texture.format = RedFormat
  if (colour) texture.colorSpace = SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

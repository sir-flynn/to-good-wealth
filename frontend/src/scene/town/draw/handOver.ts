// Hands a town that has been drawn to the graphics card. Only the page needs this, so what draws a town can do without three.js.
import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, Sphere, Vector3 } from 'three'
import type { Sheet } from './fromAbove'
import { FINE, type Welded } from './weld'

export function geometryOf({ position, normal, ink, uv, info, index }: Welded) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 4))
  geometry.setAttribute('normal', new BufferAttribute(normal, 4, true))
  geometry.setAttribute('ink', new BufferAttribute(ink, 4, true))
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.setAttribute('info', new BufferAttribute(info, 4))
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.boundingSphere = new Sphere(new Vector3(0, 8 * FINE, 0), 78 * FINE)
  return geometry
}

export function textureOf({ size, data }: Sheet) {
  const texture = new DataTexture(data, size, size, RGBAFormat)
  Object.assign(texture, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8, needsUpdate: true })
  return texture
}

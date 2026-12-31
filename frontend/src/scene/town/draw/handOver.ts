// Hands a town that has been drawn to the graphics card. Only the page needs this, so what draws a town can do without three.js.
import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, RGBAFormat, Sphere, Vector3 } from 'three'
import type { Sheet } from './fromAbove'
import { townMaterial } from './material'
import type { DrawnTown } from './town'
import { FINE, type Welded } from './weld'

export function geometryOf({ position, normal, ink, uv, info, index }: Omit<Welded, 'ranges' | 'ends'>) {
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

/**
 * A town for the scene, drawn in two calls: first how far away everything is, before anything else in the scene, and then the paint, on what is
 * in front alone.
 */
export function inTwoCalls(geometry: BufferGeometry, { material, first }: Pick<ReturnType<typeof townMaterial>, 'material' | 'first'>) {
  const town = new Mesh(geometry, material)
  const before = new Mesh(geometry, first)
  before.renderOrder = -1
  before.layers = town.layers // the same ones, so that nobody has to set them twice
  before.raycast = () => {} // whoever points at a town points at its paint
  town.add(before)
  return town
}

/** A town to put in the scene all at once, and the light to keep up to date. */
export function raiseTown({ mesh, heights, paints }: DrawnTown, steps: number) {
  const { material, first, light } = townMaterial({ map: textureOf(heights), paint: textureOf(paints), steps })
  light.uEnds.value = mesh.ends.slice(1)
  const town = inTwoCalls(geometryOf(mesh), { material, first })
  const dispose = () => [town.geometry, material, first, light.uMap.value, light.uPaint.value].forEach((each) => each.dispose())
  return { town, light, dispose }
}

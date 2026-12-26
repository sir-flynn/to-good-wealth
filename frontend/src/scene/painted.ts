import { BufferAttribute, type BufferGeometry, Color, type ColorRepresentation } from 'three'

/** Gives every vertex one colour, so parts in different colours can share a material and a draw. */
export function painted(geometry: BufferGeometry, colour: ColorRepresentation): BufferGeometry {
  const { r, g, b } = new Color(colour)
  const count = geometry.attributes.position.count
  const colours = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3)
  return geometry.setAttribute('color', new BufferAttribute(colours, 3))
}

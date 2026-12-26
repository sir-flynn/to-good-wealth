import { MeshStandardMaterial, PlaneGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const SIZE = 3
const LINE = 0.03
const HEIGHT = 0.02

const sides = [-1, 1].flatMap((side) => {
  const offset = side * (SIZE / 2 - LINE / 2)
  return [
    new PlaneGeometry(SIZE, LINE).rotateX(-Math.PI / 2).translate(0, HEIGHT, offset),
    new PlaneGeometry(LINE, SIZE).rotateX(-Math.PI / 2).translate(offset, HEIGHT, 0),
  ]
})
const geometry = mergeGeometries(sides)
const material = new MeshStandardMaterial({ color: '#ffb469', emissive: '#ffb469', emissiveIntensity: 2.4 })

/** A line of lamplight round the plinth, matching the active space on the board. */
export function HighlightRing() {
  return <mesh geometry={geometry} material={material} dispose={null} />
}

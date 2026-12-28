import { InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry } from 'three'

/** One small upright square for each spot, or for a share of them. A spot is where it is and a seed from 0 to 1. */
export function spotGeometry(spots: Float32Array, share: number) {
  const plane = new PlaneGeometry(1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.index = plane.index
  geometry.setAttribute('position', plane.getAttribute('position'))
  geometry.setAttribute('spot', new InstancedBufferAttribute(spots, 4))
  geometry.instanceCount = Math.round((spots.length / 4) * share)
  return geometry
}

import type { PlaceCategory } from '../../net/protocol'
import { createSolidMaterial } from '../materials/solid'
import { modelGeometry } from '../sculpt/model'
import { buildMarker } from './builders'

const marker = createSolidMaterial('low', 'plain', 8)
marker.lamps.value = 1

/** A tiny sculpture for one kind of place, about 0.32 tall on a 0.25 wide disc, standing on its origin. */
export function PlaceMarker({ category }: { category: PlaceCategory }) {
  const { solid } = modelGeometry(`marker-${category}`, 'low', (s) => buildMarker(s, category))
  return <mesh geometry={solid} material={marker.material} castShadow receiveShadow dispose={null} />
}

import { useEffect, useMemo } from 'react'
import type { PlaceCategory } from '../../net/protocol'
import { useQuality } from '../../settings/quality'
import { createSolidMaterial } from '../materials/solid'
import { modelGeometry } from '../sculpt/model'
import { buildMarker } from './builders'

/** A tiny sculpture for one kind of place, about 0.32 tall on a 0.25 wide disc, standing on its origin. */
export function PlaceMarker({ category }: { category: PlaceCategory }) {
  const { detail, surface } = useQuality()
  const { solid } = modelGeometry(`marker-${category}`, 'low', (s) => buildMarker(s, category))
  // painted as the house is, so that its shaders are there already when somebody lands
  const material = useMemo(() => {
    const { material, lamps } = createSolidMaterial(detail, surface, 8)
    lamps.value = 1
    return material
  }, [detail, surface])
  useEffect(() => () => material.dispose(), [material])
  return <mesh geometry={solid} material={material} castShadow receiveShadow dispose={null} />
}

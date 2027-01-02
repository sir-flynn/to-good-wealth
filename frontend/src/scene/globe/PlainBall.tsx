import { useEffect, useMemo } from 'react'
import { useQuality } from '../../settings/quality'
import { useTextures } from '../textures/sets'
import { createGlobeMaterial } from './globeMaterial'

/** The ball as it is until the map of the whole world has come, and for good where there is none. */
export function PlainBall() {
  const { detail, surface } = useQuality()
  const { globe } = useTextures(surface)
  const material = useMemo(() => createGlobeMaterial(surface, globe), [surface, globe])
  useEffect(() => () => {
    material.dispose()
    for (const picture of Object.values(globe)) picture.dispose() // from the graphics card alone: it goes back there if it is wanted again
  }, [material, globe])
  const sides = surface === 'finest' ? 192 : detail === 'high' ? 96 : 48
  return (
    <mesh material={material} castShadow receiveShadow>
      <sphereGeometry args={[1, sides, (sides * 2) / 3]} />
    </mesh>
  )
}

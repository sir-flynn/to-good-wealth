import { useEffect, useMemo } from 'react'
import { useQuality } from '../settings/quality'
import { createShoreGeometry } from './shoreGeometry'
import { createShoreMaterial } from './shoreMaterial'

/** Headlands and lit houses between the water and the far ridges. */
export function Shore() {
  const mirrored = useQuality().reflections !== 'planar'
  const geometry = useMemo(createShoreGeometry, [])
  const land = useMemo(() => createShoreMaterial(false), [])
  const reflection = useMemo(() => createShoreMaterial(true), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => {
    land.dispose()
    reflection.dispose()
  }, [land, reflection])
  return (
    <>
      <mesh geometry={geometry} material={land} frustumCulled={false} />
      {mirrored && <mesh geometry={geometry} material={reflection} frustumCulled={false} />}
    </>
  )
}

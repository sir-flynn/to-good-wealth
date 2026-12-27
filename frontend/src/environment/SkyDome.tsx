import { useEffect, useMemo } from 'react'
import { useQuality } from '../settings/quality'
import { createSkyMaterial } from './skyMaterial'

export function SkyDome() {
  const { lighting } = useQuality()
  const material = useMemo(() => createSkyMaterial(lighting), [lighting])
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh material={material} frustumCulled={false} renderOrder={1}>
      <sphereGeometry args={[1, 32, 24]} />
    </mesh>
  )
}

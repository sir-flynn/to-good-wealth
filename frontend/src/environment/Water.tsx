import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { CircleGeometry } from 'three'
import { useQuality } from '../settings/quality'
import { createMirrorWater, createSkyWater } from './waterMaterial'

const RADIUS = 1400
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0]

function MirrorWater({ fine }: { fine: boolean }) {
  const { width, height } = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const water = useMemo(() => createMirrorWater(new CircleGeometry(RADIUS, 96), fine ? 4 : 2, fine ? 3 : 2), [fine])

  useEffect(() => {
    const scale = dpr * (fine ? 0.85 : 0.6)
    water.mirror.getRenderTarget().setSize(Math.round(width * scale), Math.round(height * scale))
  }, [water, width, height, dpr, fine])
  useEffect(() => () => {
    water.mirror.dispose()
    water.mirror.geometry.dispose()
  }, [water])
  useFrame(water.refresh)

  return <primitive object={water.mirror} rotation={FLAT} />
}

function SkyWater({ ripples }: { ripples: boolean }) {
  const material = useMemo(() => createSkyWater(ripples), [ripples])
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh material={material} rotation={FLAT}>
      <circleGeometry args={[RADIUS, 96]} />
    </mesh>
  )
}

export function Water() {
  const { reflections, antialias } = useQuality()
  if (reflections === 'planar') return <MirrorWater fine={antialias === 'smaa'} />
  return <SkyWater ripples={reflections === 'simple'} />
}

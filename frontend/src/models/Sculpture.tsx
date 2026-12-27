import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import { Drips } from '../environment/rainwater/Drips'
import { Splashes } from '../environment/rainwater/Splashes'
import { useQuality } from '../settings/quality'
import { eavesOf } from './materials/eaves'
import { glassFor } from './materials/glass'
import { landingSpots } from './materials/landingSpots'
import { createSolidMaterial } from './materials/solid'
import type { Detail } from './materials/solid'
import { modelGeometry } from './sculpt/model'
import type { ModelBuilder, ModelGeometry } from './sculpt/model'

interface Finish {
  detail: Detail
  lamps: number
  grain: number
}

/** A model that is kept for as long as the page is open. */
export function Sculpture({ name, builder, ...finish }: Finish & { name: string; builder: ModelBuilder }) {
  const geometry = useMemo(() => modelGeometry(name, finish.detail, builder), [name, finish.detail, builder])
  return <Sculpted geometry={geometry} {...finish} />
}

/** Draws a sculpted model in two calls (solid, glass) and eases its lamps so they never jump. */
export function Sculpted({ geometry, detail, lamps, grain }: Finish & { geometry: ModelGeometry }) {
  const { surface } = useQuality()
  const solid = useMemo(() => createSolidMaterial(detail, surface, grain), [detail, surface, grain])
  useEffect(() => () => solid.material.dispose(), [solid])
  useLayoutEffect(() => solid.shelter(geometry.solid), [solid, geometry])
  const spots = useMemo(() => landingSpots(geometry.solid.userData.shelter), [geometry])
  const eaves = useMemo(() => eavesOf(geometry.solid.userData.shelter), [geometry])
  useFrame((_, delta) => {
    solid.lamps.value = MathUtils.damp(solid.lamps.value, lamps, 3, delta)
  })
  return (
    <group dispose={null}>
      <mesh geometry={geometry.solid} material={solid.material} castShadow receiveShadow />
      <Splashes spots={spots} size={0.1 / grain} wander={0} />
      <Drips eaves={eaves} />
      {geometry.glass && <mesh geometry={geometry.glass} material={glassFor(surface)} />}
    </group>
  )
}

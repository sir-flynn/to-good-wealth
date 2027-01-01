import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Matrix4, type Mesh, type MeshStandardMaterial } from 'three'
import { look } from '../environment/atmosphere'
import { useQuality } from '../settings/quality'
import { glassFor } from './materials/glass'
import { createSolidMaterial } from './materials/solid'
import type { Detail } from './materials/solid'
import { ModelWater } from './ModelWater'
import { modelGeometry } from './sculpt/model'
import type { ModelBuilder, ModelGeometry } from './sculpt/model'

const toModel = new Matrix4()

interface Finish {
  detail: Detail
  lamps: number
  grain: number
  /** Whether it stands beyond the reach of the shadow map, and so finds its own shade. */
  beyond?: boolean
  /** What its glass is for: see glass.ts. */
  glass?: Parameters<typeof glassFor>[1]
  /** Anything more to do to its material. The same one each time, or the material is made again. */
  also?: (material: MeshStandardMaterial) => void
}

/** A model that is kept for as long as the page is open. */
export function Sculpture({ name, builder, ...finish }: Finish & { name: string; builder: ModelBuilder }) {
  const geometry = useMemo(() => modelGeometry(name, finish.detail, builder), [name, finish.detail, builder])
  return <Sculpted geometry={geometry} {...finish} />
}

/** Draws a sculpted model in two calls (solid, glass) and eases its lamps so they never jump. */
export function Sculpted({ geometry, detail, lamps, grain, beyond = false, glass, also }: Finish & { geometry: ModelGeometry }) {
  const { surface, shade } = useQuality()
  const steps = beyond ? shade : 0
  const mesh = useRef<Mesh>(null)
  const solid = useMemo(() => {
    const made = createSolidMaterial(detail, surface, grain, steps)
    also?.(made.material)
    return made
  }, [detail, surface, grain, steps, also])
  useEffect(() => () => solid.material.dispose(), [solid])
  useLayoutEffect(() => solid.shelter(geometry.solid), [solid, geometry])
  useFrame((_, delta) => {
    solid.lamps.value = MathUtils.damp(solid.lamps.value, lamps, 3, delta)
    if (solid.lightFrom && mesh.current) solid.lightFrom.value.copy(look.keyFrom).transformDirection(toModel.copy(mesh.current.matrixWorld).invert())
  })
  return (
    <group dispose={null}>
      <mesh ref={mesh} geometry={geometry.solid} material={solid.material} castShadow receiveShadow />
      {surface === 'finest' && <ModelWater shelter={geometry.solid.userData.shelter} grain={grain} />}
      {geometry.glass && <mesh geometry={geometry.glass} material={glassFor(surface, glass)} />}
    </group>
  )
}

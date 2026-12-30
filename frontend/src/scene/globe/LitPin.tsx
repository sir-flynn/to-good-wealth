import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, MathUtils, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { LAMP } from '../board/finishes'
import { useMoving } from '../pace/useMoving'
import { placeVector } from './globeMath'
import type { Focus } from './useFocus'

const UP = new Vector3(0, 1, 0)
const HEIGHT = 0.34
const SETTLED = 0.005

/** The pin of the place that has come up, taller than the rest and lit. */
export function LitPin({ focus, radius }: { focus: Focus; radius: number }) {
  const group = useRef<Group>(null)
  const tell = useMoving('pin')
  const { position, turn } = useMemo(() => {
    const normal = placeVector(focus.lat, focus.lng)
    return { position: normal.clone().multiplyScalar(radius), turn: new Quaternion().setFromUnitVectors(UP, normal) }
  }, [focus, radius])
  const glow = useMemo(() => new MeshStandardMaterial({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.6 }), [])
  useEffect(() => () => glow.dispose(), [glow])
  useEffect(() => { group.current?.scale.setScalar(0.01) }, [focus])

  useFrame((_, delta) => {
    if (!group.current) return
    group.current.scale.setScalar(MathUtils.damp(group.current.scale.x, 1, 5, delta))
    tell(group.current.scale.x < 1 - SETTLED)
  })

  return (
    <group ref={group} position={position} quaternion={turn}>
      <mesh material={glow} position-y={HEIGHT / 2}><cylinderGeometry args={[0.009, 0.006, HEIGHT, 8]} /></mesh>
      <mesh material={glow} position-y={HEIGHT}><sphereGeometry args={[0.062, 20, 14]} /></mesh>
    </group>
  )
}

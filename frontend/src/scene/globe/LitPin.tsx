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

interface Props {
  focus: Focus
  radius: number
  /** The most of it that may show, 0 to 1, given where it stands. */
  share?: (root: Vector3) => number
}

/** The pin of the place that has come up, taller than the rest and lit. */
export function LitPin({ focus, radius, share }: Props) {
  const group = useRef<Group>(null)
  const tell = useMoving('pin')
  const grown = useRef(0)
  const { normal, position, turn } = useMemo(() => {
    const normal = placeVector(focus.lat, focus.lng)
    return { normal, position: normal.clone().multiplyScalar(radius), turn: new Quaternion().setFromUnitVectors(UP, normal) }
  }, [focus, radius])
  const glow = useMemo(() => new MeshStandardMaterial({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.6 }), [])
  useEffect(() => () => glow.dispose(), [glow])
  useEffect(() => {
    grown.current = 0.01
    group.current?.scale.setScalar(0.01)
  }, [focus])

  useFrame((_, delta) => {
    if (!group.current) return
    grown.current = MathUtils.damp(grown.current, 1, 5, delta)
    group.current.scale.setScalar(Math.max(0.001, Math.min(grown.current, share?.(normal) ?? 1)))
    tell(grown.current < 1 - SETTLED)
  })

  return (
    <group ref={group} position={position} quaternion={turn}>
      <mesh material={glow} position-y={HEIGHT / 2}><cylinderGeometry args={[0.009, 0.006, HEIGHT, 8]} /></mesh>
      <mesh material={glow} position-y={HEIGHT}><sphereGeometry args={[0.062, 20, 14]} /></mesh>
    </group>
  )
}

import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { Yacht } from '../../models'
import { useSettings } from '../../settings/store'

/** A yacht at anchor on the open water, riding it very slightly. */
export function MooredYacht({ lamps }: { lamps: number }) {
  const hull = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!hull.current || useSettings.getState().reducedMotion) return
    const t = clock.elapsedTime
    hull.current.rotation.x = Math.sin(t * 0.55) * 0.008
    hull.current.rotation.y = Math.sin(t * 0.13) * 0.03
    hull.current.position.y = Math.sin(t * 0.4) * 0.015
  })
  return <group ref={hull}><Yacht lamps={lamps} /></group>
}

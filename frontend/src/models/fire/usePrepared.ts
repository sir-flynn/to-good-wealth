import { useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useRef } from 'react'
import type { Object3D } from 'three'
import { useQuality } from '../../settings/quality'
import { compileFor, elsewhere } from '../../scene/compile'
import { finishes } from '../../scene/effects/finishing'

/**
 * Becomes true once the shaders of something that joins the scene in mid-game are ready. Drawn any sooner, it would hold up
 * the whole page. Ask again, with another `version`, whenever its materials are replaced.
 */
export function usePrepared(object: RefObject<Object3D | null>, version: unknown): RefObject<boolean> {
  const offScreen = finishes(useQuality())
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const ready = useRef(false)
  useEffect(() => {
    let current = true
    ready.current = false
    if (object.current) void compileFor(offScreen ? elsewhere : null, gl, object.current, camera, scene, () => current).then(() => { if (current) ready.current = true })
    return () => { current = false }
  }, [object, version, offScreen, gl, scene, camera])
  return ready
}

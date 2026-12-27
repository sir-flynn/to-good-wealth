import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { Color } from 'three'
import { useQuality } from '../settings/quality'
import { look } from './atmosphere'
import { conduct } from './conduct'
import { createSkyLightMap } from './skyLightMap'

const SECONDS_BETWEEN = { simple: 4, soft: 2, full: 1, cinematic: 0.6 }
const NOTICEABLE = 0.006

const apart = (a: Color, b: Color) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)

/** Lights every material from the current sky, redrawn only once the sky has changed enough to see. */
export function SkyLight() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const { lighting } = useQuality()
  const map = useRef<Awaited<ReturnType<typeof createSkyLightMap>>>(null)
  const drawn = useRef({ busy: false, at: 0, horizon: look.horizon.clone(), zenith: look.zenith.clone() })

  useLayoutEffect(() => {
    let current = true
    const create = async () => {
      conduct(0) // the first map is made before the first frame has set the sky's colours
      const made = await createSkyLightMap(gl, lighting)
      if (!current) return made.dispose()
      map.current?.dispose()
      map.current = made
      scene.environment = made.texture
      drawn.current.busy = false
    }
    void create()
    // a graphics card that has restarted comes back with an empty map
    gl.domElement.addEventListener('webglcontextrestored', create)
    return () => {
      current = false
      gl.domElement.removeEventListener('webglcontextrestored', create)
      scene.environment = null
      map.current?.dispose()
      map.current = null
    }
  }, [gl, scene, lighting])

  useFrame(({ clock }) => {
    const last = drawn.current
    if (!map.current) return
    if (last.busy) {
      last.busy = !map.current.step()
      return
    }
    const changed = apart(last.horizon, look.horizon) + apart(last.zenith, look.zenith) > NOTICEABLE
    if (!changed || clock.elapsedTime - last.at < SECONDS_BETWEEN[lighting]) return
    last.busy = true
    last.at = clock.elapsedTime
    last.horizon.copy(look.horizon)
    last.zenith.copy(look.zenith)
  })
  return null
}

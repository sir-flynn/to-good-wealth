import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { Color } from 'three'
import { useQuality } from '../settings/quality'
import { look } from './atmosphere'
import { conduct } from './conduct'
import { evening } from './useEnvironment'
import { stage } from '../scene/stage/stage'
import { whenUnseen } from '../scene/change/understudy'
import { createSkyLightMap, SKY_SIZE } from './skyLightMap'

const SECONDS_BETWEEN = { simple: 4, soft: 2, full: 1, cinematic: 0.6 }
const NOTICEABLE = 0.006

/** Whether the map that every shader asks for is not to come, so that nobody waits for it. */
export const skyLight = { failed: false }

const apart = (a: Color, b: Color) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)

/** Lights every material from the current sky, redrawn only once the sky has changed enough to see. */
export function SkyLight() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const { lighting } = useQuality()
  const size = SKY_SIZE[lighting]
  const wanted = useRef(lighting)
  const map = useRef<Awaited<ReturnType<typeof createSkyLightMap>>>(null)
  const drawn = useRef({ busy: false, at: 0, horizon: look.horizon.clone(), zenith: look.zenith.clone() })

  useLayoutEffect(() => {
    wanted.current = lighting
    void map.current?.see(lighting).then(changed => { if (changed) drawn.current.busy = true })
  }, [lighting])

  // Made again only for a level that needs it larger or smaller: that takes too long to do for every change.
  useLayoutEffect(() => {
    let current = true
    const create = async () => {
      skyLight.failed = false
      conduct(0) // the first map is made before the first frame has set the sky's colours
      const made = await createSkyLightMap(gl, wanted.current)
      if (!current) return made.dispose()
      map.current?.dispose()
      map.current = made
      scene.environment = made.texture
      drawn.current.busy = await made.see(wanted.current)
    }
    const tryToCreate = () => create().catch((error: unknown) => {
      if (!current) return
      skyLight.failed = true
      console.warn('The sky lights nothing:', error)
    })
    void tryToCreate()
    // a graphics card that has restarted comes back with an empty map
    gl.domElement.addEventListener('webglcontextrestored', tryToCreate)
    return () => {
      current = false
      gl.domElement.removeEventListener('webglcontextrestored', tryToCreate)
      scene.environment = null
      const last = map.current
      whenUnseen(() => last?.dispose())
      map.current = null
    }
  }, [gl, scene, size])

  useFrame(({ clock }) => {
    const last = drawn.current
    if (!map.current || !stage.boardShown) return
    if (last.busy) {
      last.busy = !map.current.step()
      return
    }
    const changed = apart(last.horizon, look.horizon) + apart(last.zenith, look.zenith) > NOTICEABLE
    if (!changed || clock.elapsedTime - last.at < (evening.share ? 0 : SECONDS_BETWEEN[lighting])) return // evening falls in a second
    last.busy = true
    last.at = clock.elapsedTime
    last.horizon.copy(look.horizon)
    last.zenith.copy(look.zenith)
  })
  return null
}

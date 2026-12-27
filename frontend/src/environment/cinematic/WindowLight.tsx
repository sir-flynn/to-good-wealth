import { useFrame } from '@react-three/fiber'
import type { RefObject } from 'react'
import type { SpotLight } from 'three'
import { HOUSE_POSITION, HOUSE_SCALE, type Vec3 } from '../../scene/layout'
import { uniforms } from '../atmosphere'

/** At the back of the upper rooms, just under the ceiling, so the window bars and the balcony rail cast their own shadows outside. */
const INSIDE: Vec3 = [-1.65, 2.44, -3.6]
const FROM = INSIDE.map((v, i) => HOUSE_POSITION[i] + v * HOUSE_SCALE) as Vec3
const TOWARDS: Vec3 = [0.4, -0.2, 0.5]
const ANGLE = 1.05
const POWER = 58
const REACH = 17
const NEAR = 0.35
/** Rooms full of lamps are a broad light: this wide, in the terrace's own units. */
const ACROSS = 0.16
const SOFTNESS = (ACROSS / (2 * Math.tan(ANGLE))) * ((REACH - NEAR) / (REACH * NEAR))
/** By day it reaches nothing, so no surface spends time on it, yet the number of lights and so the shaders never change. */
const OUT = 0.01

/** Lamplight from the upper rooms falling across the terrace, with the shadows of the windows, the globe and the pieces in it. */
export function WindowLight({ ref }: { ref: RefObject<SpotLight | null> }) {
  useFrame(() => {
    const light = ref.current
    if (!light) return
    light.intensity = POWER * uniforms.lamps.value
    light.distance = light.intensity > 0 ? REACH : OUT
    light.target.updateMatrixWorld()
  })
  return (
    <spotLight
      ref={ref}
      position={FROM}
      target-position={TOWARDS}
      color="#ffa04c"
      angle={ANGLE}
      penumbra={0.5}
      decay={1}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-radius={SOFTNESS}
      shadow-bias={-0.0006}
      shadow-normalBias={0.02}
      shadow-camera-near={NEAR}
    />
  )
}

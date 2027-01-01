import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import type { DirectionalLight } from 'three'
import { useQuality } from '../settings/quality'
import { look, uniforms } from './atmosphere'
import { CinematicLights } from './cinematic/CinematicLights'

const DISTANCE = 24
/** The board and the house. The dreams, further out, find their own shade: see models/materials/shade.ts. */
const REACH = 12
const CENTRE_Z = -4

/** One moving key light, the sun handing over to the moon, plus a soft fill from the camera's side. */
function SunAndFill() {
  const { shadows } = useQuality()
  const scene = useThree((state) => state.scene)
  const key = useRef<DirectionalLight>(null)
  const fill = useRef<DirectionalLight>(null)

  useFrame(() => {
    if (!key.current || !fill.current) return
    key.current.color.copy(look.key)
    key.current.intensity = look.keyPower
    key.current.position.copy(look.keyFrom).multiplyScalar(DISTANCE)
    key.current.position.z += CENTRE_Z
    key.current.target.position.z = CENTRE_Z
    key.current.target.updateMatrixWorld()
    fill.current.color.copy(look.fill)
    fill.current.intensity = look.fillPower + uniforms.flash.value * 0.5
    scene.environmentIntensity = look.ambient
  })

  return (
    <>
      <directionalLight
        key={String(shadows)}
        name="sun"
        ref={key}
        castShadow={shadows !== false}
        shadow-mapSize={[shadows || 1, shadows || 1]}
        shadow-radius={2}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03 + 40 / (shadows || 1)}
      >
        <orthographicCamera attach="shadow-camera" args={[-REACH, REACH, REACH, -REACH, 1, 48]} />
      </directionalLight>
      <directionalLight name="fill" ref={fill} position={[6, 9, 12]} />
    </>
  )
}

export function Lights() {
  const { lighting, shadows } = useQuality()
  return lighting === 'cinematic' && shadows ? <CinematicLights shadows={shadows} /> : <SunAndFill />
}

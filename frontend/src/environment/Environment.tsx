import { useFrame, useThree } from '@react-three/fiber'
import type { Fog } from 'three'
import { look, SKY_BOOST } from './atmosphere'
import { conduct } from './conduct'
import { Lights } from './Lights'
import { lerp } from './math'
import { Rain } from './Rain'
import { Rainwater } from './rainwater/Rainwater'
import { Shore } from './Shore'
import { SkyDome } from './SkyDome'
import { SkyLight } from './SkyLight'
import { Water } from './Water'

const BEFORE_EVERYTHING = -100

/** Reads the clock once a frame, ahead of the parts that draw it. */
function Conductor() {
  const scene = useThree((state) => state.scene)
  useFrame((_, delta) => {
    conduct(delta)
    const fog = scene.fog as Fog | null
    if (!fog) return
    fog.color.copy(look.horizon).multiplyScalar(SKY_BOOST)
    fog.near = lerp(90, 22, look.mist)
    fog.far = lerp(900, 190, look.mist)
  }, BEFORE_EVERYTHING)
  return <fog attach="fog" args={['#a26b97', 90, 900]} />
}

export function Environment() {
  return (
    <>
      <Conductor />
      <SkyDome />
      <Shore />
      <Water />
      <Rain />
      <Rainwater />
      <Lights />
      <SkyLight />
    </>
  )
}

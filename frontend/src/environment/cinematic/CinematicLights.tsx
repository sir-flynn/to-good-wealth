import './contactShadow'
import './gentleShine'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { DirectionalLight, SpotLight } from 'three'
import { look, uniforms } from '../atmosphere'
import { aimAtTerrace } from './shadowFit'
import { shareShadow } from './sunShadow'
import { takeTurns } from './takeTurns'
import { type Balance, temper } from './temper'
import { WindowLight } from './WindowLight'

/** How far the key light takes on the colour of the sky it comes from. */
const AFTERGLOW = 0.4

const balance: Balance = { key: 0, fill: 0, ambient: 0, exposure: 0, across: 0 }

/** The sun or moon with a true soft shadow, a faint fill, and the glow of the house falling across the board after dark. */
export function CinematicLights({ shadows }: { shadows: number }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const key = useRef<DirectionalLight>(null)
  const fill = useRef<DirectionalLight>(null)
  const windows = useRef<SpotLight>(null)
  const frame = useRef(0)

  useEffect(() => {
    const usual = gl.toneMappingExposure
    return () => { gl.toneMappingExposure = usual }
  }, [gl])

  useFrame(() => {
    if (!key.current || !fill.current) return
    temper(look, balance)
    key.current.color.copy(look.key).lerp(look.glow, AFTERGLOW * look.glowAmount * (1 - look.overcast))
    key.current.intensity = balance.key
    aimAtTerrace(key.current, look.keyFrom, balance.across)
    key.current.target.updateMatrixWorld()
    shareShadow(key.current)
    fill.current.color.copy(look.fill)
    fill.current.intensity = balance.fill + uniforms.flash.value * 0.5
    scene.environmentIntensity = balance.ambient
    gl.toneMappingExposure = balance.exposure
    takeTurns(frame.current++, [key.current, windows.current])
  })

  return (
    <>
      <directionalLight ref={key} castShadow shadow-mapSize={[shadows, shadows]} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      <directionalLight ref={fill} position={[6, 9, 12]} />
      <WindowLight ref={windows} />
    </>
  )
}

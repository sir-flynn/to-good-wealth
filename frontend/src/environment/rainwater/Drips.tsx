import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { InstancedBufferAttribute, type Mesh, ShaderMaterial } from 'three'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { uniforms } from '../atmosphere'
import { dripFragment, dripVertex } from './shaders/drip'
import { spotGeometry } from './spotGeometry'
import { waterUniforms } from './waterUniforms'

/** Where each drop leaves from, as (x, y, z, seed), and how far it has to fall. */
export interface Eaves { spots: Float32Array; falls: Float32Array }

/** Water dripping off an edge, for as long as the film on it lasts. Only at the finest level. */
export function Drips({ eaves }: { eaves: Eaves }) {
  const { surface } = useQuality()
  return surface === 'finest' && eaves.falls.length > 0 && <Falling {...eaves} />
}

function Falling({ spots, falls }: Eaves) {
  const { particles } = useQuality()
  const mesh = useRef<Mesh>(null)
  const geometry = useMemo(
    () => spotGeometry(spots, particles).setAttribute('fall', new InstancedBufferAttribute(falls, 1)),
    [spots, falls, particles],
  )
  const material = useMemo(() => new ShaderMaterial({
    uniforms: { uRainwater: waterUniforms.uRainwater, horizon: uniforms.horizon },
    vertexShader: dripVertex, fragmentShader: dripFragment, transparent: true, depthWrite: false,
  }), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    if (mesh.current) mesh.current.visible = waterUniforms.uRainwater.value.x > 0.05 && !useSettings.getState().reducedMotion
  })
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />
}

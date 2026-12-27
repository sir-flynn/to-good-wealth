import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Mesh, ShaderMaterial } from 'three'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { uniforms } from '../atmosphere'
import { dripFragment, dripVertex } from './shaders/drip'
import { spotGeometry } from './spotGeometry'
import { waterUniforms } from './waterUniforms'

interface Props { spots: Float32Array; fall: number }

/** Water dripping off an edge, for as long as the film on it lasts. Only at the finest level. */
export function Drips(props: Props) {
  const { surface } = useQuality()
  return surface === 'finest' && <Falling {...props} />
}

function Falling({ spots, fall }: Props) {
  const { particles } = useQuality()
  const mesh = useRef<Mesh>(null)
  const geometry = useMemo(() => spotGeometry(spots, particles), [spots, particles])
  const material = useMemo(() => new ShaderMaterial({
    uniforms: { uRainwater: waterUniforms.uRainwater, horizon: uniforms.horizon, fall: { value: fall } },
    vertexShader: dripVertex, fragmentShader: dripFragment, transparent: true, depthWrite: false,
  }), [fall])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    if (mesh.current) mesh.current.visible = waterUniforms.uRainwater.value.x > 0.05 && !useSettings.getState().reducedMotion
  })
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />
}

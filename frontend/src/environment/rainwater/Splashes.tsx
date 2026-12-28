import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Mesh, ShaderMaterial } from 'three'
import { useQuality } from '../../settings/quality'
import { uniforms } from '../atmosphere'
import { splashFragment, splashVertex } from './shaders/splash'
import { spotGeometry } from './spotGeometry'
import { waterUniforms } from './waterUniforms'

interface Props {
  /** Four numbers for each place a drop may land: where it is, and a seed from 0 to 1. */
  spots: Float32Array
  size: number
  /** How far from its place each drop may land. */
  wander: number
}

/** Small crowns of water where drops hit something flat. Drawn only while it rains, and only at the finest level. */
export function Splashes(props: Props) {
  const { surface } = useQuality()
  return surface === 'finest' && props.spots.length > 0 && <Crowns {...props} />
}

function Crowns({ spots, size, wander }: Props) {
  const { particles } = useQuality()
  const mesh = useRef<Mesh>(null)
  const geometry = useMemo(() => spotGeometry(spots, particles), [spots, particles])
  const material = useMemo(() => new ShaderMaterial({
    uniforms: { uRainwater: waterUniforms.uRainwater, horizon: uniforms.horizon, size: { value: size }, wander: { value: wander } },
    vertexShader: splashVertex, fragmentShader: splashFragment, transparent: true, depthWrite: false,
  }), [size, wander])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    if (mesh.current) mesh.current.visible = waterUniforms.uRainwater.value.z > 0.01
  })
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />
}

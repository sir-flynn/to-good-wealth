import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial, type Mesh } from 'three'
import { useQuality } from '../settings/quality'
import { look, uniforms } from './atmosphere'
import { fract } from './math'
import { rainFragment, rainVertex } from './shaders/rain'

const MOST_DROPS = 3200

function createDrops(count: number) {
  const plane = new PlaneGeometry(1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.index = plane.index
  geometry.setAttribute('position', plane.getAttribute('position'))
  // An additive quasi-random sequence spreads the drops evenly without clumps.
  const drops = Float32Array.from({ length: count * 4 }, (_, i) => fract((Math.floor(i / 4) + 1) * [0.8567, 0.7339, 0.6287, 0.5386][i % 4]))
  geometry.setAttribute('drop', new InstancedBufferAttribute(drops, 4))
  geometry.instanceCount = count
  return geometry
}

export function Rain() {
  const { particles } = useQuality()
  const mesh = useRef<Mesh>(null)
  const count = Math.round(MOST_DROPS * particles)
  const geometry = useMemo(() => createDrops(count), [count])
  const material = useMemo(
    () => new ShaderMaterial({ uniforms: { ...uniforms }, vertexShader: rainVertex, fragmentShader: rainFragment, transparent: true, depthWrite: false }),
    [],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    if (mesh.current) mesh.current.visible = look.rain > 0.01 && count > 0
  })
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />
}

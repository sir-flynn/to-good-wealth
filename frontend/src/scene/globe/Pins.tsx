import { useFrame } from '@react-three/fiber'
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { type InstancedMesh, type Material, Object3D, Vector3 } from 'three'
import { PLACES } from '../places'
import { gatherPins } from './globeMath'

const helper = new Object3D()
const UP = new Vector3(0, 1, 0)
const STEM = 0.13
/** Less than this much of a pin is a change nobody sees. */
const UNSEEN = 0.004

const headSize = (count: number) => 1 + Math.log2(count) * 0.16

interface Props {
  radius: number
  metal: Material
  /** How much of a pin shows, 0 to 1, given where it stands. Asked for every picture; without it they all stand. */
  share?: (root: Vector3) => number
}

/** Where the places are, in two draws. The taller lit pin marks the exact one that comes up. */
export function Pins({ radius, metal, share }: Props) {
  const stems = useRef<InstancedMesh>(null)
  const heads = useRef<InstancedMesh>(null)
  const pins = useMemo(() => gatherPins(PLACES), [])
  const shown = useRef<number[]>([])

  const stand = useCallback((i: number, part: number) => {
    const { root, count } = pins[i]
    helper.quaternion.setFromUnitVectors(UP, root)
    helper.position.copy(root).multiplyScalar(radius + (STEM * part) / 2)
    helper.scale.setScalar(part)
    helper.updateMatrix()
    stems.current?.setMatrixAt(i, helper.matrix)
    helper.position.copy(root).multiplyScalar(radius + STEM * part)
    helper.scale.setScalar(headSize(count) * part)
    helper.updateMatrix()
    heads.current?.setMatrixAt(i, helper.matrix)
    shown.current[i] = part
  }, [pins, radius])

  const arrange = useCallback((share: (root: Vector3) => number) => {
    let changed = false
    pins.forEach(({ root }, i) => {
      const part = share(root)
      const before = shown.current[i] ?? -1
      if (part === before || (part > 0 && part < 1 && Math.abs(part - before) < UNSEEN)) return
      stand(i, part)
      changed = true
    })
    if (changed && stems.current && heads.current) stems.current.instanceMatrix.needsUpdate = heads.current.instanceMatrix.needsUpdate = true
  }, [pins, stand])

  useLayoutEffect(() => {
    shown.current = []
    arrange(share ?? (() => 1))
  }, [arrange, share])
  useFrame(() => { if (share) arrange(share) })

  return (
    <>
      <instancedMesh ref={stems} material={metal} args={[undefined, undefined, pins.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.0065, 0.005, STEM, 6]} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, pins.length]} frustumCulled={false}>
        <icosahedronGeometry args={[0.024, 2]} />
        <meshStandardMaterial color="#f1e6ec" roughness={0.3} />
      </instancedMesh>
    </>
  )
}

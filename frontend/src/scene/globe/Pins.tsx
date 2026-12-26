import { useLayoutEffect, useMemo, useRef } from 'react'
import { type InstancedMesh, Object3D, Vector3 } from 'three'
import { BRONZE } from '../board/finishes'
import { PLACES } from '../places'
import { gatherPins } from './globeMath'

const helper = new Object3D()
const UP = new Vector3(0, 1, 0)
const STEM = 0.13

const headSize = (count: number) => 1 + Math.log2(count) * 0.16

/** Where the places are, in two draws. The taller lit pin marks the exact one that comes up. */
export function Pins({ radius }: { radius: number }) {
  const stems = useRef<InstancedMesh>(null)
  const heads = useRef<InstancedMesh>(null)
  const pins = useMemo(() => gatherPins(PLACES), [])

  useLayoutEffect(() => {
    if (!stems.current || !heads.current) return
    pins.forEach(({ root, count }, i) => {
      helper.quaternion.setFromUnitVectors(UP, root)
      helper.position.copy(root).multiplyScalar(radius + STEM / 2)
      helper.scale.setScalar(1)
      helper.updateMatrix()
      stems.current?.setMatrixAt(i, helper.matrix)
      helper.position.copy(root).multiplyScalar(radius + STEM)
      helper.scale.setScalar(headSize(count))
      helper.updateMatrix()
      heads.current?.setMatrixAt(i, helper.matrix)
    })
    stems.current.instanceMatrix.needsUpdate = true
    heads.current.instanceMatrix.needsUpdate = true
  }, [pins, radius])

  return (
    <>
      <instancedMesh ref={stems} args={[undefined, undefined, pins.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.0065, 0.005, STEM, 6]} />
        <meshStandardMaterial {...BRONZE} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, pins.length]} frustumCulled={false}>
        <icosahedronGeometry args={[0.024, 2]} />
        <meshStandardMaterial color="#f1e6ec" roughness={0.3} />
      </instancedMesh>
    </>
  )
}

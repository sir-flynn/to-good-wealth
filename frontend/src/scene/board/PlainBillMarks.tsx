import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Color, type InstancedMesh, Object3D } from 'three'
import { JOINT, RINGS, tileOf } from '../layout'
import { buildPlainBillMark, HALVED } from './plainBillMark'

const helper = new Object3D()
const ITS_OWN = new Color('#fff')
/** From the edges of its space to the middle of the sheet. */
const INSET = 0.13

/** A bronze sheet in the outer corner of every space that costs half of what it did, clear of the icon and the pieces. */
export function PlainBillMarks() {
  const mesh = useRef<InstancedMesh>(null)
  const geometry = useMemo(buildPlainBillMark, [])
  useEffect(() => () => geometry.dispose(), [geometry])

  useLayoutEffect(() => {
    if (!mesh.current) return
    HALVED.forEach(({ ring, pos }, i) => {
      const { pitch, top } = RINGS[ring]
      const { position: [x, , z], out } = tileOf(ring, pos)
      const corner = (pitch - JOINT) / 2 - INSET
      // to the right along the front and back, and to the far end up either side
      const [along, across] = out[0] ? [0, -corner] : [corner, 0]
      helper.position.set(x + out[0] * corner + along, top, z + out[1] * corner + across)
      helper.updateMatrix()
      mesh.current?.setMatrixAt(i, helper.matrix)
      mesh.current?.setColorAt(i, ITS_OWN) // the shader is then the one OwnerMarks uses, which is ready before anybody needs this
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [])

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, HALVED.length]} frustumCulled={false} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.5} metalness={0.45} />
    </instancedMesh>
  )
}

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Color, type InstancedMesh, Object3D } from 'three'
import { useGame } from '../../net/store'
import { RINGS, tileOf } from '../layout'
import { OUTER_COUNT } from '../spaces'
import { buildOwnerMark } from './ownerMark'

const helper = new Object3D()
const colour = new Color()

/** An enamel bar in the owner's colour along the outer edge of every venture somebody holds. */
export function OwnerMarks() {
  const mesh = useRef<InstancedMesh>(null)
  const geometry = useMemo(buildOwnerMark, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const outer = useGame(s => s.state?.outer)
  const players = useGame(s => s.state?.players)

  useLayoutEffect(() => {
    if (!mesh.current) return
    const { pitch, top } = RINGS.outer
    for (let i = 0; i < OUTER_COUNT; i++) {
      const owner = players?.find(p => p.id === outer?.[i]?.ownerId)
      const { position: [x, , z], rotation, out } = tileOf('outer', i)
      helper.position.set(x + out[0] * pitch * 0.455, top, z + out[1] * pitch * 0.455)
      helper.rotation.y = rotation
      helper.scale.setScalar(owner ? 1 : 0)
      helper.updateMatrix()
      mesh.current.setMatrixAt(i, helper.matrix)
      mesh.current.setColorAt(i, colour.set(owner?.colour ?? '#fff'))
    }
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [outer, players])

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, OUTER_COUNT]} frustumCulled={false} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.32} />
    </instancedMesh>
  )
}

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, Quaternion, Vector3 } from 'three'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { bronzeFor } from '../board/bronze'
import type { BoardMaterials } from '../board/materials'
import { Label } from '../labels/Label'
import { GLOBE, type Vec3 } from '../layout'
import { useMoving } from '../pace/useMoving'
import { useBoard } from '../store'
import { useTextures } from '../textures/sets'
import { facing } from './globeMath'
import { createGlobeMaterial } from './globeMaterial'
import { LitPin } from './LitPin'
import { Pins } from './Pins'
import { Stand } from './Stand'
import { useFocus } from './useFocus'

const LABEL_AT: Vec3 = [GLOBE.position[0], GLOBE.centre + GLOBE.radius + 0.42, GLOBE.position[2]]
const DRIFT = 0.045
const TURN_SPEED = 2.6
/** Radians from where it is going. Further than its drift ever leaves it, so that drifting is not taken for turning. */
const TURNED = 0.03
const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const TILT = new Quaternion().setFromAxisAngle(X, 0.45)
const LONDON_YAW = -Math.PI / 2 - 0.35

const goal = new Quaternion()
const view = new Vector3()
const centre = new Vector3()

/** The world on its plinth: it drifts until a place comes up, then turns to show it. */
export function Globe({ materials }: { materials: BoardMaterials }) {
  const { detail, surface } = useQuality()
  const focus = useFocus()
  const onTheBoard = useBoard(s => s.viewing === null)
  const ball = useRef<Group>(null)
  const yaw = useRef(LONDON_YAW)
  const tell = useMoving('globe')
  const { globe } = useTextures(surface)
  const material = useMemo(() => createGlobeMaterial(surface, globe), [surface, globe])
  useEffect(() => () => material.dispose(), [material])
  const sides = surface === 'finest' ? 192 : detail === 'high' ? 96 : 48

  useFrame(({ camera }, delta) => {
    if (!ball.current) return
    const { reducedMotion } = useSettings.getState()
    if (focus) {
      view.copy(camera.position).sub(ball.current.getWorldPosition(centre)).normalize()
      // a little above eye level, so the pin stands up rather than pointing straight at the viewer
      view.y += 0.22
      goal.copy(facing(focus.lat, focus.lng, view))
      yaw.current = Math.atan2(view.x, view.z) - (focus.lng * Math.PI) / 180 - Math.PI / 2
    } else {
      if (!reducedMotion) yaw.current += delta * DRIFT
      goal.setFromAxisAngle(Y, yaw.current).premultiply(TILT)
    }
    tell(ball.current.quaternion.angleTo(goal) > TURNED)
    ball.current.quaternion.slerp(goal, reducedMotion ? 1 : 1 - Math.exp(-TURN_SPEED * Math.min(delta, 0.1)))
  })

  return (
    <group position={GLOBE.position} scale={GLOBE.radius}>
      <group ref={ball} position-y={GLOBE.centre / GLOBE.radius}>
        <mesh material={material} castShadow receiveShadow>
          <sphereGeometry args={[1, sides, (sides * 2) / 3]} />
        </mesh>
        <Pins radius={1} metal={bronzeFor(surface)} />
        {focus && <LitPin focus={focus} radius={1} />}
      </group>
      <Stand materials={materials} metal={bronzeFor(surface)} />
      {focus && onTheBoard && <Label at={LABEL_AT} title={focus.name} lit />}
    </group>
  )
}

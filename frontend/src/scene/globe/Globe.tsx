import { useFrame } from '@react-three/fiber'
import { useCallback, useLayoutEffect, useRef } from 'react'
import { type Group, type Mesh, Quaternion, Vector3 } from 'three'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { bronzeFor } from '../board/bronze'
import type { BoardMaterials } from '../board/materials'
import { Label } from '../labels/Label'
import { GLOBE, type Vec3 } from '../layout'
import { useMoving } from '../pace/useMoving'
import { useBoard } from '../store'
import { boardGlobe } from './boardGlobe'
import { FineStand } from './FineStand'
import { clearOfBand, clearOfHoop, drifting, facing, yawOf } from './globeMath'
import { LitPin } from './LitPin'
import { Pins } from './Pins'
import { PlainBall } from './PlainBall'
import { Stand } from './Stand'
import { useFineGlobe } from './useFineGlobe'
import { useFocus } from './useFocus'

const LABEL_AT: Vec3 = [GLOBE.position[0], GLOBE.centre + GLOBE.radius + 0.42, GLOBE.position[2]]
const DRIFT = 0.045
const TURN_SPEED = 2.6
/** Radians from where it is going. Further than its drift ever leaves it, so that drifting is not taken for turning. */
const TURNED = 0.03
const LONDON_YAW = -Math.PI / 2 - 0.35

const goal = new Quaternion()
const turnOfStand = new Quaternion()
const view = new Vector3()
const centre = new Vector3()
const up = new Vector3()

/** The world on its plinth: it drifts until a place comes up, then turns to show it. A journey may hold it, and turn it instead. */
export function Globe({ materials }: { materials: BoardMaterials }) {
  const { surface } = useQuality()
  const focus = useFocus()
  const onTheBoard = useBoard(s => s.viewing === null)
  const ball = useRef<Group>(null)
  const stand = useRef<Group>(null)
  const stone = useRef<Mesh>(null)
  const yaw = useRef(LONDON_YAW)
  const wasHeld = useRef(false)
  const tell = useMoving('globe')
  const fine = useFineGlobe()

  useLayoutEffect(() => {
    if (!fine || !ball.current || !stand.current || !stone.current) return
    boardGlobe.parts = {
      turning: ball.current, ball: fine.ball, stand: stand.current, covers: [fine.band, fine.metal, stone.current],
      fit: distance => fine.fit(distance / GLOBE.radius),
    }
    return () => boardGlobe.withdraw()
  }, [fine])

  /** A place on the ball, as it now lies between the parts of the stand. */
  const seenFromStand = useCallback((root: Vector3) => {
    up.copy(root)
    if (ball.current) up.applyQuaternion(ball.current.quaternion)
    return stand.current ? up.applyQuaternion(turnOfStand.copy(stand.current.quaternion).conjugate()) : up
  }, [])
  const pinShare = useCallback((root: Vector3) => {
    const place = seenFromStand(root)
    return Math.min(clearOfBand(place), clearOfHoop(place)) * boardGlobe.marks
  }, [seenFromStand])
  // it is far taller than the hoop, and must be seen from wherever the camera is
  const litShare = useCallback((root: Vector3) => clearOfBand(seenFromStand(root)) * boardGlobe.marks, [seenFromStand])

  useFrame(({ camera }, delta) => {
    if (!ball.current) return
    const { reducedMotion } = useSettings.getState()
    ball.current.getWorldPosition(centre)
    if (!boardGlobe.held) fine?.fit(camera.position.distanceTo(centre) / GLOBE.radius)
    if (wasHeld.current && !boardGlobe.held) yaw.current = yawOf(ball.current.quaternion)
    wasHeld.current = boardGlobe.held
    if (boardGlobe.held) goal.copy(ball.current.quaternion)
    else if (focus) {
      view.copy(camera.position).sub(centre).normalize()
      // a little above eye level, so the pin stands up rather than pointing straight at the viewer
      view.y += 0.22
      goal.copy(facing(focus.lat, focus.lng, view))
      yaw.current = Math.atan2(view.x, view.z) - (focus.lng * Math.PI) / 180 - Math.PI / 2
    } else {
      if (!reducedMotion) yaw.current += delta * DRIFT
      drifting(yaw.current, goal)
    }
    tell(ball.current.quaternion.angleTo(goal) > TURNED)
    ball.current.quaternion.slerp(goal, reducedMotion ? 1 : 1 - Math.exp(-TURN_SPEED * Math.min(delta, 0.1)))
  })

  return (
    <group position={GLOBE.position} scale={GLOBE.radius}>
      <group ref={ball} position-y={GLOBE.centre / GLOBE.radius}>
        {fine ? <primitive object={fine.ball} /> : <PlainBall />}
        <Pins radius={1} metal={bronzeFor(surface)} share={fine ? pinShare : undefined} />
        {focus && <LitPin focus={focus} radius={1} share={fine ? litShare : undefined} />}
      </group>
      {fine ? <FineStand piece={fine} materials={materials} stand={stand} stone={stone} /> : <Stand materials={materials} metal={bronzeFor(surface)} />}
      {focus && onTheBoard && <Label at={LABEL_AT} title={focus.name} lit />}
    </group>
  )
}

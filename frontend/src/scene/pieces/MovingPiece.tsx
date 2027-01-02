import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { type Group, MathUtils } from 'three'
import type { Player, Roll } from '../../net/protocol'
import { Piece, pieceInfo } from '../../pieces'
import { useQuality } from '../../settings/quality'
import { RINGS, type Slot, slot as slotFor } from '../layout'
import { useMoving } from '../pace/useMoving'
import type { Spot } from '../spaces'
import { arrived, mark } from '../store'
import { live } from './live'
import { legPose, type Leg, pathPose, type Pose } from './travel'
import { type Journey, useJourney } from './useJourney'

const ALONE = slotFor(0, 1)
const SETTLED = 0.005

const endOf = (leg: Leg): Spot => (leg.kind === 'cross' ? leg.to : { ring: leg.ring, pos: leg.from + leg.steps })

/** Moves the journey on by some milliseconds and says where the piece is. */
function advance(id: string, journey: Journey, ms: number, motion: Parameters<typeof legPose>[2]): Pose {
  journey.elapsed += ms
  while (journey.stages.length && journey.elapsed >= journey.stages[0].duration) {
    const [{ duration, leg }] = journey.stages.splice(0, 1)
    journey.elapsed -= duration
    if (leg) journey.rest = endOf(leg)
    else mark(id, journey.bound)
    if (!journey.stages.length) {
      journey.rest = journey.bound
      arrived(id, journey.bound)
    }
  }
  const stage = journey.stages[0]
  if (stage?.leg) return legPose(stage.leg, journey.elapsed / stage.duration, motion)
  if (!stage) journey.elapsed = 0
  return pathPose(journey.rest.ring, journey.rest.pos)
}

interface Props { player: Player; roll: Roll | null; slot: Slot }

export function MovingPiece({ player, roll, slot }: Props) {
  const { detail, surface } = useQuality()
  const group = useRef<Group>(null)
  const journey = useJourney(player, roll)
  const stance = useRef({ ...slot })
  const { motion } = pieceInfo[player.piece]
  const tell = useMoving('piece')

  useFrame((_, delta) => {
    if (!group.current) return
    const walking = Boolean(journey.current.stages[0]?.leg)
    const pose = advance(player.id, journey.current, Math.min(delta, 0.1) * 1000, motion)
    const goal = walking ? ALONE : slot
    const now = stance.current
    now.along = MathUtils.damp(now.along, goal.along, 6, delta)
    now.across = MathUtils.damp(now.across, goal.across, 6, delta)
    now.scale = MathUtils.damp(now.scale, goal.scale, 6, delta)
    const shuffling = Math.max(Math.abs(now.along - goal.along), Math.abs(now.across - goal.across), Math.abs(now.scale - goal.scale)) > SETTLED
    tell(shuffling || journey.current.stages.length > 0)
    const { pitch } = RINGS[journey.current.rest.ring]
    const sin = Math.sin(pose.yaw)
    const cos = Math.cos(pose.yaw)
    group.current.position.set(
      pose.x + (sin * now.along + cos * now.across) * pitch,
      pose.y + (!walking && live.raised.id === player.id ? live.raised.by : 0),
      pose.z + (cos * now.along - sin * now.across) * pitch,
    )
    group.current.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
    group.current.scale.setScalar(now.scale)
    if (walking) {
      live.travelling = true
      live.position.copy(group.current.position)
    }
  })

  return <group ref={group}><Piece piece={player.piece} colour={player.colour} detail={surface === 'finest' ? 'finest' : detail} /></group>
}

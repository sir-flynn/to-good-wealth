import type { Player } from '../../net/protocol'
import { RINGS, slot, type Slot, type Vec3 } from '../layout'
import { pathPose } from './travel'

type Placed = Pick<Player, 'id' | 'ring' | 'pos'>

/** The part of its space a piece has, by who else is on it. */
export function slotOf(player: Placed, players: Placed[]): Slot {
  const sharing = players.filter(p => p.ring === player.ring && p.pos === player.pos)
  return slot(sharing.findIndex(p => p.id === player.id), sharing.length)
}

/** Where a piece stands once it has come to rest. */
export function standingAt(player: Placed, players: Placed[]): Vec3 {
  const { along, across } = slotOf(player, players)
  const { pitch } = RINGS[player.ring]
  const { x, y, z, yaw } = pathPose(player.ring, player.pos)
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)]
  return [x + (sin * along + cos * across) * pitch, y, z + (cos * along - sin * across) * pitch]
}

import { useThree } from '@react-three/fiber'
import type { Craze } from '../../net/protocol'
import { useGame } from '../../net/store'
import { useLayout } from '../../ui/useLayout'
import { tooThinForLabels } from '../camera/insets'
import { Label } from '../labels/Label'
import { standingAt } from '../pieces/standing'
import { useBoard } from '../store'
import { clockName } from './crazeClock'

/** Clear of a balloon with its space to itself. */
const ABOVE = 0.92

/** What the label says while the fame lasts. Signing a bad offer stops the clock, though people still know the face. */
export function crazeLabel({ caption, minutes, spoiled, ended }: Craze): { title: string; more: string | null } | null {
  return ended ? null : { title: caption.charAt(0).toUpperCase() + caption.slice(1), more: spoiled ? null : clockName(minutes) }
}

/** What people know the famous player for, over their piece, and for how long. Out of the way while the piece is moving, and where there is no room for it. */
export function CrazeLabel() {
  const layout = useLayout()
  const height = useThree(s => s.size.height)
  const players = useGame(s => s.state?.players)
  const player = players?.find(p => p.craze)
  const hidden = useBoard(s => s.viewing !== null || tooThinForLabels(layout, height, s.covered) || (player !== undefined && s.moving.includes(player.id)))
  const label = player?.craze && crazeLabel(player.craze)
  if (!players || !player || !label || hidden) return null
  const [x, y, z] = standingAt(player, players)
  return <Label at={[x, y + ABOVE, z]} {...label} lit />
}

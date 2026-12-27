import { useFrame } from '@react-three/fiber'
import { useGame } from '../../net/store'
import { live } from './live'
import { MovingPiece } from './MovingPiece'
import { slotOf } from './standing'

const BEFORE_PIECES = -1

export function Pieces() {
  const players = useGame(s => s.state?.players)
  const roll = useGame(s => s.state?.lastRoll ?? null)
  useFrame(() => { live.travelling = false }, BEFORE_PIECES)

  return players?.map(player => <MovingPiece key={player.id} player={player} roll={roll} slot={slotOf(player, players)} />)
}

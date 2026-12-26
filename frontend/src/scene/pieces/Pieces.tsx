import { useFrame } from '@react-three/fiber'
import { useGame } from '../../net/store'
import { slot } from '../layout'
import { live } from './live'
import { MovingPiece } from './MovingPiece'

const BEFORE_PIECES = -1

export function Pieces() {
  const players = useGame(s => s.state?.players)
  const roll = useGame(s => s.state?.lastRoll ?? null)
  useFrame(() => { live.travelling = false }, BEFORE_PIECES)

  return players?.map(player => {
    const sharing = players.filter(p => p.ring === player.ring && p.pos === player.pos)
    return <MovingPiece key={player.id} player={player} roll={roll} slot={slot(sharing.indexOf(player), sharing.length)} />
  })
}

import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'

/** Beside a player's money, for as long as it lasts. When it might stop is not for anybody to know. How it ended is told at the start of their next turn. */
export function CarNote({ state, me: { id, car } }: { state: GameState; me: Player }) {
  if (car?.ticking) return <p className={text.note}>The engine is ticking.</p>
  return car?.lesson && state.phase === 'roll' && state.turnId === id ? <p className={text.quiet}>{car.lesson}</p> : null
}

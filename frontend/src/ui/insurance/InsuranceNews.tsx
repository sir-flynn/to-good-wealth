import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { coverHindsight, justEnded } from '../logic/insurance'

/** At the start of a turn: how cover that has just ended worked out. */
export const InsuranceNews = ({ state, me }: { state: GameState; me: Player }) =>
  justEnded(state, me).map((cover) => <p key={cover.id} className={text.quiet}>{coverHindsight(cover)}</p>)

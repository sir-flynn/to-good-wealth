import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { rateNews } from '../logic/rates'

/** Speaks up at the start of a turn when rates have moved or a deal has ended. */
export const RateNews = ({ state: { rates }, me }: { state: GameState; me: Player }) =>
  rates && rateNews(rates, me).map((line) => <p key={line} className={text.quiet}>{line}</p>)

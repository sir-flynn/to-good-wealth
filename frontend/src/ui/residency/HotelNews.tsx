import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { stayLine } from '../logic/abroad'
import { justLeft, monthNews, stayHindsight } from '../logic/residency'

/** At the start of a turn: a stay that has only just begun, or what one that has just ended came to. */
export function HotelNews({ state, me }: { state: GameState; me: Player }) {
  const stay = me.residency
  const abroad = me.taxes?.abroad
  const past = justLeft(state, me)
  return (
    <>
      {stay && stay.months.length === 0 && <p className={text.quiet}>{monthNews(stay)}{abroad?.suite ? ` ${stayLine(abroad, abroad.suite)}` : ''}</p>}
      {past && <p className={text.body}>{stayHindsight(past)}</p>}
      {past?.lesson && <p className={text.quiet}>{past.lesson}</p>}
    </>
  )
}

import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { missedNews } from '../logic/away'

/** For a player who dropped out and is back, until they next roll. */
export function MissedNote({ me: { missed } }: { me: Player }) {
  if (!missed || (missed.turns === 0 && missed.offers.length === 0)) return null
  return (
    <div>
      <p className={text.note}>While you were away</p>
      <p className={text.body}>{missedNews(missed).join(' ')}</p>
    </div>
  )
}

import { audio } from '../../audio'
import { useGame } from '../../net/store'
import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { missedNews } from '../logic/away'
import styles from './MissedNote.module.css'
import { missedKey, useSettled } from './settled'

/** For a player who dropped out or sat still and is back, until they say they have read it or next roll. */
export function MissedNote({ state, me: { missed, still } }: { state: GameState; me: Player }) {
  const read = useSettled((settled) => settled.missed)
  const reasons = useGame((game) => game.mine?.reasons)
  if (still || !missed || (missed.turns === 0 && missed.offers.length === 0 && !missed.settled?.length && !missed.tax && !missed.vat) || read === missedKey(state, missed)) return null
  return (
    <div>
      <p className={styles.top}>
        <span className={text.note}>While you were away</span>
        <button
          type="button"
          className={styles.done}
          onClick={() => {
            audio.play('ui-click')
            useSettled.setState({ missed: missedKey(state, missed) })
          }}
        >
          Got it
        </button>
      </p>
      <p className={text.body}>{missedNews(missed, reasons).join(' ')}</p>
    </div>
  )
}

import { useContext } from 'react'
import { audio } from '../../audio'
import type { GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import text from '../common/text.module.css'
import { missedNews } from '../logic/away'
import styles from './MissedNote.module.css'
import { missedKey, useSettled } from './settled'
import { InReel } from './InReel'

/** What to say to a player who dropped out or sat still and is back, and how to put it away. Nothing once they have read it or next roll. */
export function useMissed(state: GameState, { missed, still }: Player): { words: string; read: () => void } | null {
  const read = useSettled((settled) => settled.missed)
  const reasons = useGame((game) => game.mine?.reasons)
  if (still || !missed || (missed.turns === 0 && missed.offers.length === 0 && !missed.settled?.length && !missed.tax && !missed.vat) || read === missedKey(state, missed)) return null
  return { words: missedNews(missed, reasons).join(' '), read: () => useSettled.setState({ missed: missedKey(state, missed) }) }
}

/** Beside whatever a moment is about. Before a roll on the table `First` deals it. */
export function MissedNote({ state, me }: { state: GameState; me: Player }) {
  const inReel = useContext(InReel) !== null
  const missed = useMissed(state, me)
  if (!missed || (!inReel && state.phase === 'roll' && state.turnId === me.id)) return null
  return (
    <div>
      <p className={styles.top}>
        <span className={text.note}>While you were away</span>
        <button
          type="button"
          className={styles.done}
          onClick={() => {
            audio.play('ui-click')
            missed.read()
          }}
        >
          Got it
        </button>
      </p>
      <p className={text.body}>{missed.words}</p>
    </div>
  )
}

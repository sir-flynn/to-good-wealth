import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { audio } from '../../audio'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import type { OpenPanel } from '../panels'
import { useLayout } from '../useLayout'
import { isDeciding } from '../logic/cardMoves'
import { dreamAhead, dreamReady } from '../logic/dreamRoute'
import { barOf, dreamOf } from '../logic/progress'
import { runwayNow, runwayOf } from '../logic/runway'
import { CashNote } from './CashNote'
import styles from './MoneyButton.module.css'

interface Props { state: GameState; me: Player; open: OpenPanel }

/** Cash and progress in one line for phones, and where to borrow. Tapping it opens the full statement. */
export function MoneyButton({ state, me, open }: Props) {
  const roomForDigits = useLayout() === 'landscape' ? 100_000 : 1_000_000
  const progress = barOf(state, me)
  const runway = runwayOf(me)
  const dream = me.ring === 'outer' && !hasDream(me) && !dreamReady(state, me) && dreamOf(state, me) // once they can buy it, a line of its own says so
  return (
    <button
      type="button"
      className={styles.button}
      aria-haspopup="dialog"
      onClick={() => {
        audio.play('ui-click')
        open('statement')
      }}
    >
      <span>
        <span className={`${text.figure} ${styles.cash}`}>{me.cash >= roomForDigits ? shortMoney(me.cash) : money(me.cash)}</span>
        {me.ring === 'inner' && <span className={styles.loans}>Money and loans</span>}
      </span>
      {progress && (
        <span className={styles.progress}>
          <span className={styles.label}>{progress.label}</span>
          <ProgressBar value={progress.value} label="Progress" />
        </span>
      )}
      {dream && <span className={styles.dream}>{dream.name}, {dreamAhead(state, me)}</span>}
      {runway ? <span className={styles.runway}>{runwayNow(runway, isDeciding(state, me))}</span> : !hasDream(me) && <CashNote me={me} />}
    </button>
  )
}

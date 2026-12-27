import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { audio } from '../../audio'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import type { OpenPanel } from '../panels'
import { useLayout } from '../useLayout'
import { bankOpen } from '../logic/loans'
import { cashProgress, dreamOf, grindProgress } from '../logic/progress'
import styles from './MoneyButton.module.css'

interface Props { state: GameState; me: Player; open: OpenPanel }

/** Cash and progress in one line for phones, and where to borrow. Tapping it opens the full statement. */
export function MoneyButton({ state, me, open }: Props) {
  const roomForDigits = useLayout() === 'landscape' ? 100_000 : 1_000_000
  const dream = dreamOf(state, me)
  const goodLife = me.ring === 'outer' && dream
  const progress = me.fame ? me.fame.reputation / 100 : goodLife ? cashProgress(me, dream) : grindProgress(me)
  const label = goodLife ? 'of dream' : 'of expenses'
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
        {me.ring === 'inner' && <span className={styles.loans}>{bankOpen(state, me) ? 'Borrow, repay' : 'Loans'}</span>}
      </span>
      <span className={styles.progress}>
        <span className={styles.label}>{me.fame ? `Reputation ${me.fame.reputation}` : `${Math.floor(progress * 100)}% ${label}`}</span>
        <ProgressBar value={progress} label="Progress" />
      </span>
    </button>
  )
}

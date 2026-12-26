import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { cashProgress, dreamOf, stampProgress } from '../logic/progress'
import { plural } from '../logic/words'
import { DreamButton } from './DreamButton'
import styles from './Progress.module.css'

interface Props {
  state: GameState
  me: Player
  /** Clears the way when the player asks to look at the dream. */
  onShowDream?: () => void
}

export function GoodLifeProgress({ state, me, onShowDream }: Props) {
  const dream = dreamOf(state, me)
  return (
    <div className={styles.progress}>
      {dream && (
        <>
          <DreamButton dream={dream} onShow={onShowDream} />
          <p className={text.quiet}>{shortMoney(me.cash)} of {shortMoney(dream.price)}</p>
          <ProgressBar value={cashProgress(me, dream)} label="Dream price in cash" />
          <p className={text.quiet}>{me.stamps.length} of {plural(dream.stamps, 'stamp')}</p>
          <ProgressBar value={stampProgress(me, dream)} label="Passport stamps needed" />
        </>
      )}
      <p className={styles.month}>
        <span>Each payday</span>
        <span>+{money(me.outerIncome)}</span>
      </p>
      {me.residency && me.residency.months.length > 0 && (
        <p className={styles.month}>
          <span>{me.residency.place.name}</span>
          <span>-{money(me.residency.cost)}</span>
        </p>
      )}
    </div>
  )
}

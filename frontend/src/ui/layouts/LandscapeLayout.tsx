import { GoalLine } from '../closing/GoalLine'
import { Tools } from '../common/Tools'
import { isLongRead } from '../logic/craze'
import { DreamReady } from '../money/DreamReady'
import { MoneyButton } from '../money/MoneyButton'
import { PassportButton } from '../passport/PassportButton'
import { TurnButton } from '../players/TurnButton'
import { ActionPanel } from '../turn/ActionPanel'
import styles from './LandscapeLayout.module.css'
import type { LayoutProps } from './props'

/** Board on the left, one full-height column of money and moves under the right thumb. */
export function LandscapeLayout({ state, me, moving, open }: LayoutProps) {
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <TurnButton state={state} myId={me.id} open={open} />
        <Tools open={open} />
      </header>
      <div className={styles.goal}><GoalLine state={state} me={me} open={open} /></div>
      <div className={`${styles.column} ${isLongRead(state, moving) ? styles.roomy : ''}`}>
        <div className={styles.bar}>
          <MoneyButton state={state} me={me} open={open} />
          <PassportButton state={state} me={me} open={open} />
        </div>
        <DreamReady state={state} me={me} />
        <ActionPanel state={state} me={me} moving={moving} />
      </div>
    </div>
  )
}

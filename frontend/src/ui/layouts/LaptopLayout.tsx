import { NowPlaying } from '../../settings/NowPlaying'
import { Tools } from '../common/Tools'
import { Logo } from '../Logo'
import { MoneyPanel } from '../money/MoneyPanel'
import { LogPanel } from '../players/LogPanel'
import { PlayersStrip } from '../players/PlayersStrip'
import { ActionPanel } from '../turn/ActionPanel'
import styles from './LaptopLayout.module.css'
import type { LayoutProps } from './props'

/** The board fills the window; players run along the top and everything to act on stands at the right. */
export function LaptopLayout({ state, me, moving, open }: LayoutProps) {
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <div className={styles.corner}>
          <div className={styles.brand}>
            <Logo variant="mark" className={styles.logo} />
            <Tools open={open} />
          </div>
          <NowPlaying />
        </div>
        <PlayersStrip state={state} myId={me.id} />
      </header>
      <div className={styles.log}><LogPanel state={state} open={open} /></div>
      <div className={styles.side}>
        <ActionPanel state={state} me={me} moving={moving} />
        <MoneyPanel state={state} me={me} open={open} />
      </div>
    </div>
  )
}

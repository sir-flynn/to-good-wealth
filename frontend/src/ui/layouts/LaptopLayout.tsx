import { NowPlaying } from '../../settings/NowPlaying'
import { GoalLine } from '../closing/GoalLine'
import { useNewDream } from '../closing/useDreamNews'
import { Tools } from '../common/Tools'
import { Logo } from '../Logo'
import { isCrowded } from '../logic/decisions'
import { DreamReady } from '../money/DreamReady'
import { MoneyButton } from '../money/MoneyButton'
import { MoneyPanel } from '../money/MoneyPanel'
import { PassportButton } from '../passport/PassportButton'
import { LogPanel } from '../players/LogPanel'
import { PlayersStrip } from '../players/PlayersStrip'
import { ActionPanel } from '../turn/ActionPanel'
import styles from './LaptopLayout.module.css'
import type { LayoutProps } from './props'

/** The board fills the window; players run along the top and everything to act on stands at the right. */
export function LaptopLayout({ state, me, moving, open }: LayoutProps) {
  // A card may need the room to be read whole, so while one is waiting for an answer, or a dream has just been won, the money shrinks to a line.
  const answering = state.phase === 'card' && state.waiting.includes(me.id)
  const news = Boolean(useNewDream(state, me))
  const brief = news || (!moving && (answering || isCrowded(state, me)))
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
      <div className={styles.log}><GoalLine state={state} me={me} open={open} /><LogPanel state={state} open={open} /></div>
      <div className={styles.side}>
        <ActionPanel state={state} me={me} moving={moving} />
        <DreamReady state={state} me={me} />
        {brief ? (
          <section className={styles.bar} aria-label="Your money">
            <MoneyButton state={state} me={me} open={open} />
            <PassportButton state={state} me={me} open={open} />
          </section>
        ) : <MoneyPanel state={state} me={me} open={open} />}
      </div>
    </div>
  )
}

import { useRef } from 'react'
import { useCover } from '../../scene/useCover'
import { NowPlaying } from '../../settings/NowPlaying'
import { useClockNews } from '../closing/useClockNews'
import { useNewDream } from '../closing/useDreamNews'
import { BayButton } from '../common/BayButton'
import { Tools } from '../common/Tools'
import { Logo } from '../Logo'
import { useLegacyNews } from '../craze/useLegacyNews'
import { useLongRead } from '../craze/useLongRead'
import { BoardHint } from '../guide/BoardHint'
import { MarketButton } from '../investor/MarketButton'
import { DreamReady } from '../money/DreamReady'
import { MoneyButton } from '../money/MoneyButton'
import { MoneyPanel } from '../money/MoneyPanel'
import { useOpening } from '../opening/useOpening'
import { PassportButton } from '../passport/PassportButton'
import { LogPanel } from '../players/LogPanel'
import { PlayersStrip } from '../players/PlayersStrip'
import { RaceLine } from '../race/RaceLine'
import { ActionPanel } from '../turn/ActionPanel'
import { useCrowded } from '../turn/useCrowded'
import { RowLine } from '../rows/RowLine'
import { WorldLine } from '../world/WorldLine'
import styles from './LaptopLayout.module.css'
import type { LayoutProps } from './props'

/** The board fills the window; players run along the top and everything to act on stands at the right. */
export function LaptopLayout({ state, me, moving, open }: LayoutProps) {
  const side = useRef<HTMLDivElement>(null)
  useCover(side, 'right')
  // A card may need the room to be read whole, so while one is waiting for an answer, or somebody else has one with a story, or there is news for the whole table, the money shrinks to a line.
  const reading = state.phase === 'card' && (state.waiting.includes(me.id) || Boolean(state.card?.publicity))
  const dream = useNewDream(state, me)
  const { legacy } = useLegacyNews(state, me)
  const { started } = useClockNews(state)
  const news = Boolean(dream || legacy || started)
  const crowds = useCrowded(state, me)
  const crowded = !moving && !news && crowds
  const long = useLongRead(state, me, moving) || crowded
  const opening = useOpening(state, me)
  const brief = news || long || Boolean(opening) || Boolean(state.pause) || (!moving && reading)
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <div className={styles.corner}>
          <div className={styles.brand}>
            <Logo variant="mark" className={styles.logo} />
            <Tools open={open} />
          </div>
          <NowPlaying />
          <BayButton />
        </div>
        <PlayersStrip state={state} myId={me.id} />
      </header>
      <div className={styles.log}><BoardHint state={state} /><RaceLine state={state} me={me} open={open} mineOnly /><WorldLine state={state} open={open} /><RowLine state={state} open={open} /><LogPanel state={state} open={open} /></div>
      <div ref={side} className={`${styles.side} ${long ? styles.roomy : ''}`}>
        <ActionPanel state={state} me={me} moving={moving} />
        <DreamReady state={state} me={me} />
        {brief ? (
          <section className={styles.bar} aria-label="Your money">
            <MoneyButton state={state} me={me} open={open} />
            <MarketButton state={state} open={open} />
            <PassportButton state={state} me={me} open={open} />
          </section>
        ) : <MoneyPanel state={state} me={me} open={open} />}
      </div>
    </div>
  )
}

import { useRef } from 'react'
import { useBoard } from '../../scene/store'
import { useCover } from '../../scene/useCover'
import { useClockNews } from '../closing/useClockNews'
import { useNewDream } from '../closing/useDreamNews'
import { BayButton } from '../common/BayButton'
import { Tools } from '../common/Tools'
import { useLegacyNews } from '../craze/useLegacyNews'
import { useLongRead } from '../craze/useLongRead'
import { BoardHint } from '../guide/BoardHint'
import { MarketButton } from '../investor/MarketButton'
import { isBeingGiven } from '../logic/craze'
import { isWeighing } from '../logic/decisions'
import { DreamReady } from '../money/DreamReady'
import { MoneyButton } from '../money/MoneyButton'
import { PassportButton } from '../passport/PassportButton'
import { TurnButton } from '../players/TurnButton'
import { RaceLine } from '../race/RaceLine'
import { ActionPanel } from '../turn/ActionPanel'
import { useCrowded } from '../turn/useCrowded'
import { RowLine } from '../rows/RowLine'
import { WorldLine } from '../world/WorldLine'
import styles from './LandscapeLayout.module.css'
import type { LayoutProps } from './props'

/** Board on the left, one full-height column of money and moves under the right thumb. */
export function LandscapeLayout({ state, me, moving, open }: LayoutProps) {
  const column = useRef<HTMLDivElement>(null)
  useCover(column, 'right')
  const wide = useBoard((board) => board.wide || board.looking)
  const dream = useNewDream(state, me)
  const { legacy } = useLegacyNews(state, me)
  const crowds = useCrowded(state, me)
  const crowded = !moving && !dream && !legacy && crowds
  const { publicity } = state.card ?? {}
  const asked = !moving && Boolean(publicity && !publicity.outcome) && state.waiting.includes(me.id) // the whole story and every answer show at once
  const long = useLongRead(state, me, moving) || crowded || asked
  const { started } = useClockNews(state)
  const called = Boolean(state.call?.waiting.includes(me.id)) || Boolean(state.pause && !state.pause.on) // a question to the table stands above the move, which must still be read
  const wider = called || Boolean(dream) || started || legacy !== null || isBeingGiven(state) || (!moving && isWeighing(state, me))
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <TurnButton state={state} myId={me.id} open={open} />
        <Tools open={open} />
      </header>
      <div className={styles.goal}><RaceLine state={state} me={me} open={open} /><div className={`${styles.abroad} ${wide ? styles.looking : ''}`}><BoardHint state={state} /><WorldLine state={state} open={open} /><RowLine state={state} open={open} /><BayButton /></div></div>
      <div ref={column} className={`${styles.column} ${long ? styles.roomy : wider ? styles.wider : ''}`}>
        <div className={styles.bar}>
          <MoneyButton state={state} me={me} open={open} />
          <MarketButton state={state} open={open} />
          <PassportButton state={state} me={me} open={open} />
        </div>
        <DreamReady state={state} me={me} />
        <ActionPanel state={state} me={me} moving={moving} />
      </div>
    </div>
  )
}

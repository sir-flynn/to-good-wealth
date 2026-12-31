import { useRef, useState } from 'react'
import { audio } from '../../audio'
import { recentre } from '../../scene/store'
import { useCover } from '../../scene/useCover'
import { useClockNews } from '../closing/useClockNews'
import { Icon } from '../common/Icon'
import { Tools } from '../common/Tools'
import { useLongRead } from '../craze/useLongRead'
import { MarketButton } from '../investor/MarketButton'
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
import styles from './PortraitLayout.module.css'
import type { LayoutProps } from './props'

/** Board on top; the current move is a sheet within reach of a thumb, above a bar of money and passport. */
export function PortraitLayout({ state, me, moving, open }: LayoutProps) {
  // Folding the sheet lasts only for the current moment, so the next thing to decide is never hidden.
  const moment = `${state.turnNo}-${state.phase}-${state.pause?.on ?? ''}`
  const [folded, setFolded] = useState('')
  const hidden = folded === moment
  const sheet = useRef<HTMLDivElement>(null)
  useCover(sheet)
  const { started } = useClockNews(state)
  const crowds = useCrowded(state, me)
  const long = useLongRead(state, me, moving) || started
  const figures = !moving && (crowds || isWeighing(state, me))

  return (
    <div className={styles.layout}>
      <div>
        <header className={styles.top}>
          <TurnButton state={state} myId={me.id} open={open} />
          <Tools open={open} />
        </header>
        <RaceLine state={state} me={me} open={open} />
        <div className={styles.abroad}><WorldLine state={state} open={open} /><RowLine state={state} open={open} /></div>
      </div>
      <div ref={sheet} className={`${styles.sheet} ${long ? styles.roomy : figures ? styles.figures : ''}`}>
        <button
          type="button"
          className={styles.fold}
          aria-expanded={!hidden}
          onClick={() => {
            audio.play(hidden ? 'ui-panel-open' : 'ui-panel-close')
            if (!hidden) recentre()
            setFolded(hidden ? '' : moment)
          }}
        >
          <Icon name={hidden ? 'up' : 'down'} size={16} weight={10} />
          {hidden ? 'Show the move' : 'See the board'}
        </button>
        {!hidden && <ActionPanel state={state} me={me} moving={moving} />}
        <DreamReady state={state} me={me} />
        <div className={styles.bar}>
          <MoneyButton state={state} me={me} open={open} />
          <MarketButton state={state} open={open} />
          <PassportButton state={state} me={me} open={open} />
        </div>
      </div>
    </div>
  )
}

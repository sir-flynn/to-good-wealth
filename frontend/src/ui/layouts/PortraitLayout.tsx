import { useContext, useEffect, useRef, useState } from 'react'
import { audio } from '../../audio'
import { endRoom, makesRoom, useCeremony } from '../../scene/honours/room'
import { lookWide, recentre, useBoard } from '../../scene/store'
import { leaveTown, useGuide } from '../../scene/town/guide'
import { useCover, useLines } from '../../scene/useCover'
import { useAway } from '../../scene/world/away'
import { useClockNews } from '../closing/useClockNews'
import { BayButton } from '../common/BayButton'
import { Icon } from '../common/Icon'
import { Tools } from '../common/Tools'
import { useLongRead } from '../craze/useLongRead'
import { BoardHint } from '../guide/BoardHint'
import { MarketButton } from '../investor/MarketButton'
import { isWeighing } from '../logic/decisions'
import { DreamReady } from '../money/DreamReady'
import { MoneyButton } from '../money/MoneyButton'
import { PassportButton } from '../passport/PassportButton'
import { TurnButton } from '../players/TurnButton'
import { RaceLine } from '../race/RaceLine'
import { ActionPanel } from '../turn/ActionPanel'
import { CallContext } from '../turn/CallContext'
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
  const wide = useBoard((board) => board.wide)
  const away = useAway((s) => s.folded)
  const atTown = useGuide((s) => s.at !== null && s.asked)
  const ceremony = useCeremony((s) => makesRoom(state, me.id, s.playerId))
  const hidden = away || ceremony || wide || atTown || folded === moment // the whole bay and a town need the room that the sheet takes, and nothing is in front of the globe when somebody sets off through it
  const sheet = useRef<HTMLDivElement>(null)
  const fold = useRef<HTMLButtonElement>(null)
  const focused = useRef<Element>(null)
  useCover(sheet)
  const lines = useRef<HTMLDivElement>(null)
  useLines(lines)
  const { started } = useClockNews(state)
  const crowds = useCrowded(state, me)
  const reading = useLongRead(state, me, moving) || started
  const long = reading && !hidden
  const figures = !hidden && !moving && (crowds || isWeighing(state, me))

  // whatever has come to wait for this player since they looked round brings them back to the board, and to the sheet
  const call = useContext(CallContext)?.key
  const known = useRef(call)
  useEffect(() => {
    if (call && call !== known.current) lookWide(false)
    known.current = call
  }, [call])

  // a pause folds the sheet from under whoever has just agreed to it with the keyboard
  useEffect(() => {
    if (hidden && focused.current?.isConnected === false && document.activeElement === document.body) fold.current?.focus({ preventScroll: true })
  }, [hidden])

  return (
    <div className={styles.layout}>
      <div ref={lines}>
        <header className={styles.top}>
          <TurnButton state={state} myId={me.id} open={open} />
          <Tools open={open} />
        </header>
        <RaceLine state={state} me={me} open={open} />
        <div className={styles.abroad}><BoardHint state={state} /><WorldLine state={state} open={open} /><RowLine state={state} open={open} /><BayButton /></div>
      </div>
      <div ref={sheet} className={`${styles.sheet} ${long ? styles.roomy : figures ? styles.figures : ''}`} onFocus={({ target }) => { focused.current = target }}>
        <button
          ref={fold}
          type="button"
          className={styles.fold}
          aria-expanded={!hidden}
          onClick={() => {
            audio.play(hidden ? 'ui-panel-open' : 'ui-panel-close')
            if (ceremony) endRoom() // the ceremony goes on behind the move
            if (wide) lookWide(false)
            if (atTown) leaveTown()
            if (!hidden) recentre()
            setFolded(hidden ? '' : moment)
          }}
        >
          <Icon name={hidden ? 'up' : 'down'} size={16} weight={10} />
          {!hidden ? 'See the board' : state.pause?.on ? 'Show the pause' : 'Show the move'}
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

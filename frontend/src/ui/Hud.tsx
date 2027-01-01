import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { useKeepGame } from '../choosing/keptGames'
import type { GameState } from '../net/protocol'
import { useGame, useMe } from '../net/store'
import { lookBack, lookWide, view } from '../scene/store'
import { SeenDreams } from './closing/SeenDreams'
import { Announcer } from './common/Announcer'
import { Notices } from './common/Notices'
import { Guide } from './guide/Guide'
import styles from './Hud.module.css'
import { LandscapeLayout } from './layouts/LandscapeLayout'
import { LaptopLayout } from './layouts/LaptopLayout'
import { PortraitLayout } from './layouts/PortraitLayout'
import { callFor } from './logic/call'
import { useLooksRound } from './opening/useLooksRound'
import { OpenedPanel } from './OpenedPanel'
import { Opening } from './opening/Opening'
import { WinScreen } from './over/WinScreen'
import { PanelContext, type PanelName } from './panels'
import { wantsTable } from './table/frame'
import { TableLayout } from './table/Layout'
import { OnTable } from './table/onTable'
import { placesFor } from './table/places'
import { PlacesContext, useRoom } from './table/usePlaces'
import { TownBar } from './towns/TownBar'
import { CallContext } from './turn/CallContext'
import { useCallTitle } from './turn/useCallTitle'
import { useShown } from './turn/useShown'
import { type Layout as Form, useLayout } from './useLayout'

/** The sizes that the table is laid at. Any other still has the old frame, whatever was asked for. */
const LAID: readonly Form[] = ['laptop', 'portrait', 'landscape']
const LAYOUTS = { laptop: LaptopLayout, portrait: PortraitLayout, landscape: LandscapeLayout }

/** Everything drawn over the board during a game. */
export function Hud() {
  const state = useGame((s) => s.state)
  const me = useMe()
  useKeepGame(state, me?.id ?? null)
  const onTable = useTable()
  if (!state || !me || state.phase === 'lobby') return null
  return (
    <div className={`${styles.hud} ${onTable && state.phase !== 'over' ? styles.table : ''}`}>
      {state.phase === 'over' ? <WinScreen state={state} myId={me.id} /> : <Playing state={state} myId={me.id} onTable={onTable} />}
      <Notices />
    </div>
  )
}

/** Whether this browser has asked for the table, and its window is of a size that has it. */
function useTable() {
  const layout = useLayout()
  const [wanted] = useState(wantsTable)
  return wanted && LAID.includes(layout)
}

function Playing({ state, myId, onTable }: { state: GameState; myId: string; onTable: boolean }) {
  const old = LAYOUTS[useLayout()]
  const Layout = onTable ? TableLayout : old
  const [panel, setPanel] = useState<PanelName | null>(null)
  const close = useCallback(() => setPanel(null), [])
  const { shown, moving } = useShown(state)
  const seen = useState<string[]>([])
  const [read, setRead] = useState(false)
  const opening = useMemo(() => ({ read, carryOn: () => setRead(true) }), [read])
  const call = callFor(shown, myId, moving)
  useCallTitle(call)
  // whoever is waited for has the board in view again
  const key = call?.key
  useEffect(() => { if (key) lookBack() }, [key])
  useLooksRound(state)
  // a dream looked at on request must not stay in view once the player has left the table
  useEffect(() => () => { lookBack(); view(null); lookWide(false) }, [])
  const me = shown.players.find((player) => player.id === myId)
  if (!me) return null
  return (
    <OnWindow onTable={onTable}><PanelContext value={setPanel}>
      <CallContext value={call}>
        <SeenDreams value={seen}>
          <Opening value={opening}>
            <Guide me={state.players.find((player) => player.id === myId) ?? me}><Layout state={shown} me={me} moving={moving} open={setPanel} /></Guide>
          </Opening>
        </SeenDreams>
        {!onTable && <TownBar players={shown.players} myId={me.id} />}
        {panel && <OpenedPanel name={panel} state={shown} me={me} onClose={close} />}
        <Announcer state={shown} myId={me.id} moving={moving} />
      </CallContext>
    </PanelContext></OnWindow>
  )
}

const PAGE = { get current() { return typeof document === 'undefined' ? null : document.documentElement } }

/** What lies open in either frame goes by the size of the whole window, and not by what is on the table. */
function OnWindow({ onTable, children }: { onTable: boolean; children: ReactNode }) {
  const { width, height } = useRoom(PAGE)
  const laid = useMemo(() => ({ width, height, places: placesFor(width, height) }), [width, height])
  return <OnTable value={onTable}><PlacesContext value={laid}>{children}</PlacesContext></OnTable>
}

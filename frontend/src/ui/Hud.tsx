import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { partOf } from '../part'
import { PartBoundary } from '../PartBoundary'
import { useKeepGame } from '../choosing/keptGames'
import type { GameState } from '../net/protocol'
import { useGame, useMe } from '../net/store'
import { lookBack, lookWide, view } from '../scene/store'
import { SeenDreams } from './closing/SeenDreams'
import { Announcer } from './common/Announcer'
import { Notices } from './common/Notices'
import { OnTheWay } from './dinner/OnTheWay'
import { Guide } from './guide/Guide'
import styles from './Hud.module.css'
import { callFor } from './logic/call'
import { useLooksRound } from './opening/useLooksRound'
import { OpenedPanel } from './OpenedPanel'
import { Opening } from './opening/Opening'
import { PanelContext, type PanelName } from './panels'
import { TableLayout } from './table/Layout'
import { fetchSheets } from './table/sheets/later'
import { fetchDealt } from './table/stages/dealt'
import { CallContext } from './turn/CallContext'
import { useCallTitle } from './turn/useCallTitle'
import { useShown } from './turn/useShown'

/** The end of a game weighs as much as a tenth of all the rest, and comes an hour later. */
const WinScreen = partOf(() => import('./over/WinScreen'), 'WinScreen')
const END_MS = 20_000 // once the board and the towns have had the line

/** Everything drawn over the board during a game. */
export function Hud() {
  const state = useGame((s) => s.state)
  const me = useMe()
  useKeepGame(state, me?.id ?? null)
  const joined = useGame((s) => s.status === 'open')
  useEffect(() => {
    if (!joined) return // a part that fails to come has the page reload
    void fetchDealt().then(fetchSheets) // at once, as somebody reads who they are
    const timer = setTimeout(WinScreen.fetch, END_MS)
    return () => clearTimeout(timer)
  }, [joined])
  if (!state || !me || state.phase === 'lobby') return null
  return (
    <div className={styles.hud}>
      {state.phase === 'over' ? <PartBoundary problem="The results did not load. Reload to see them."><Suspense><WinScreen state={state} myId={me.id} /></Suspense></PartBoundary> : <Playing state={state} myId={me.id} />}
      <Notices />
    </div>
  )
}

function Playing({ state, myId }: { state: GameState; myId: string }) {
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
    <PanelContext value={setPanel}>
      <CallContext value={call}>
        <SeenDreams value={seen}>
          <Opening value={opening}>
            <Guide me={state.players.find((player) => player.id === myId) ?? me}><TableLayout state={shown} me={me} moving={moving} open={setPanel} /></Guide>
          </Opening>
        </SeenDreams>
        {panel && <OpenedPanel name={panel} state={shown} me={me} onClose={close} />}
        <OnTheWay />
        <Announcer state={shown} myId={me.id} moving={moving} />
      </CallContext>
    </PanelContext>
  )
}

import { useState } from 'react'
import type { GameState } from '../../net/protocol'
import { OpenedPanel } from '../OpenedPanel'
import { PanelContext, type PanelName } from '../panels'
import { Finale } from './Finale'
import { Results } from './Results'
import { useFinale } from './useFinale'

interface Props { state: GameState; myId: string }

/** How it ended, for whoever was there for it, and then the results, with the ways to whatever else there is to look at. */
export function WinScreen({ state, myId }: Props) {
  const { showing, finish } = useFinale(state, myId)
  const [panel, setPanel] = useState<PanelName | null>(null)
  const me = state.players.find(({ id }) => id === myId)
  if (showing) return <Finale state={state} myId={myId} onDone={finish} />
  return (
    <PanelContext value={setPanel}>
      <Results state={state} myId={myId} open={setPanel} opened={panel && me && <OpenedPanel name={panel} state={state} me={me} onClose={() => setPanel(null)} />} />
    </PanelContext>
  )
}

import { useState } from 'react'
import type { GameState } from '../../net/protocol'
import { OpenedPanel } from '../OpenedPanel'
import { PanelContext, type PanelName } from '../panels'
import { useCornerSheet } from '../table/Corner'
import { Finale } from './Finale'
import { Results, TITLE } from './Results'
import { useFinale } from './useFinale'

interface Props { state: GameState; myId: string }

/** How it ended, for whoever was there for it, and then the results, with the ways to whatever else there is to look at. */
export function WinScreen({ state, myId }: Props) {
  const { showing, finish } = useFinale(state, myId)
  const [panel, setPanel] = useState<PanelName | null>(null)
  const me = state.players.find(({ id }) => id === myId)
  // kept here, as the results come by themselves while somebody is at the settings. The button that opened them has gone then, and the focus with it
  const { sheet, show } = useCornerSheet(showing ? undefined : setPanel, () => setTimeout(() => { if (document.activeElement === document.body) document.getElementById(TITLE)?.focus({ preventScroll: true }) }))
  return (
    <PanelContext value={setPanel}>
      {showing ? <Finale state={state} myId={myId} onDone={finish} onSheet={show} /> : <Results state={state} myId={myId} open={setPanel} onSheet={show} opened={panel && me && <OpenedPanel name={panel} state={state} me={me} onClose={() => setPanel(null)} />} />}
      {sheet}
    </PanelContext>
  )
}

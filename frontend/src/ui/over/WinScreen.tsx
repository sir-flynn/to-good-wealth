import { useState } from 'react'
import type { GameState } from '../../net/protocol'
import { MuteButton } from '../../settings/MuteButton'
import { SettingsButton } from '../../settings/SettingsButton'
import { IconButton } from '../common/IconButton'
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
  const sound = (wide: boolean) => <>{wide && <MuteButton />}<SettingsButton inGame /></>
  if (showing) return <Finale state={state} myId={myId} onDone={finish} corner={sound} />
  return (
    <PanelContext value={setPanel}>
      <Results
        state={state}
        myId={myId}
        open={setPanel}
        corner={(wide) => (
          <>
            {wide && <IconButton icon="kind:tax" label="Everything so far" onClick={() => setPanel('table')} />}
            {wide && <IconButton icon="help" label="How to play" onClick={() => setPanel('help')} />}
            {sound(wide)}
          </>
        )}
        opened={panel && me && <OpenedPanel name={panel} state={state} me={me} onClose={() => setPanel(null)} />}
      />
    </PanelContext>
  )
}

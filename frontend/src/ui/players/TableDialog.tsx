import type { GameState } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import { LeaveButton } from './LeaveButton'
import { Log } from './Log'
import { PlayerRow } from './PlayerRow'

interface Props { state: GameState; myId: string; onClose: () => void }

export function TableDialog({ state, myId, onClose }: Props) {
  return (
    <Dialog title="Around the table" onClose={onClose}>
      <ul>
        {state.players.map((player) => <PlayerRow key={player.id} player={player} state={state} myId={myId} />)}
      </ul>
      <Section title="What has happened"><Log state={state} /></Section>
      <Section title={`Room ${state.code}`}><LeaveButton /></Section>
    </Dialog>
  )
}

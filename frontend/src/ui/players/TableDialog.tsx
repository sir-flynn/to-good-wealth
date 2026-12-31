import type { GameState } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import { WhyNoVisits } from '../towns/VisitTown'
import { Log } from './Log'
import { PlayerRow } from './PlayerRow'
import { TableChoices } from './TableChoices'

interface Props { state: GameState; myId: string; onClose: () => void }

export function TableDialog({ state, myId, onClose }: Props) {
  return (
    <Dialog title="Around the table" onClose={onClose}>
      <WhyNoVisits />
      <ul>
        {state.players.map((player) => <PlayerRow key={player.id} player={player} state={state} myId={myId} onVisit={onClose} />)}
      </ul>
      <Section title={`Room ${state.code}`}><TableChoices state={state} myId={myId} onClose={onClose} /></Section>
      <Section title="What has happened"><Log state={state} /></Section>
    </Dialog>
  )
}

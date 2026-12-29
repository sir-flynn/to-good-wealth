import type { GameState } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { ScoreList } from '../fame/ScoreList'
import { closingNews } from '../logic/fame'
import { Log } from './Log'
import { PlayerRow } from './PlayerRow'
import { TableChoices } from './TableChoices'

interface Props { state: GameState; myId: string; onClose: () => void }

export function TableDialog({ state, myId, onClose }: Props) {
  return (
    <Dialog title="Around the table" onClose={onClose}>
      <ul>
        {state.players.map((player) => <PlayerRow key={player.id} player={player} state={state} myId={myId} />)}
      </ul>
      {state.closing && <Section title="Points so far"><p className={text.quiet}>{closingNews(state)}</p><ScoreList state={state} /></Section>}
      <Section title={`Room ${state.code}`}><TableChoices state={state} myId={myId} onClose={onClose} /></Section>
      <Section title="What has happened"><Log state={state} /></Section>
    </Dialog>
  )
}

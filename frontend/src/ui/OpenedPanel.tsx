import type { GameState, Player } from '../net/protocol'
import { HowToPlay } from './help/HowToPlay'
import { InvestorReports } from './investor/InvestorReports'
import { Statement } from './money/Statement'
import type { PanelName } from './panels'
import { Passport } from './passport/Passport'
import { TableDialog } from './players/TableDialog'

interface Props { name: PanelName; state: GameState; me: Player; onClose: () => void }

export function OpenedPanel({ name, state, me, onClose }: Props) {
  switch (name) {
    case 'statement': return <Statement state={state} me={me} onClose={onClose} />
    case 'passport': return <Passport state={state} me={me} onClose={onClose} />
    case 'investor': return <InvestorReports state={state} me={me} onClose={onClose} />
    case 'table': return <TableDialog state={state} myId={me.id} onClose={onClose} />
    case 'help': return <HowToPlay onClose={onClose} />
  }
}

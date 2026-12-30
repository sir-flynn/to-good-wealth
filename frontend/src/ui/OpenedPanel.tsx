import type { GameState, Player } from '../net/protocol'
import { Reputation } from './fame/Reputation'
import { HowToPlay } from './help/HowToPlay'
import { InvestorReports } from './investor/InvestorReports'
import { LettersPanel } from './letter/LettersPanel'
import { Statement } from './money/Statement'
import type { PanelName } from './panels'
import { Passport } from './passport/Passport'
import { TableDialog } from './players/TableDialog'
import { WorldDialog } from './world/WorldDialog'

interface Props { name: PanelName; state: GameState; me: Player; onClose: () => void }

export function OpenedPanel({ name, state, me, onClose }: Props) {
  switch (name) {
    case 'statement': return <Statement state={state} me={me} onClose={onClose} />
    case 'borrowing': return <Statement state={state} me={me} onClose={onClose} at="Borrowing" />
    case 'counting': return <Statement state={state} me={me} onClose={onClose} at="Counting on you" />
    case 'world': return <WorldDialog state={state} me={me} onClose={onClose} />
    case 'passport': return <Passport state={state} me={me} onClose={onClose} />
    case 'investor': return <InvestorReports state={state} me={me} onClose={onClose} />
    case 'table': return <TableDialog state={state} myId={me.id} onClose={onClose} />
    case 'reputation': return <Reputation state={state} me={me} onClose={onClose} />
    case 'letters': return <LettersPanel me={me} onClose={onClose} />
    case 'help': return <HowToPlay onClose={onClose} />
  }
}

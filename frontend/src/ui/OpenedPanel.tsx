import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import { Reputation } from './fame/Reputation'
import { HowToPlay } from './help/HowToPlay'
import { InvestorReports } from './investor/InvestorReports'
import { LandmarksDialog } from './landmarks/LandmarksDialog'
import { LettersPanel } from './letter/LettersPanel'
import { Statement } from './money/Statement'
import type { PanelName } from './panels'
import { Passport } from './passport/Passport'
import { TableDialog } from './players/TableDialog'
import { RaceDialog } from './race/RaceDialog'
import { RowDialog } from './rows/RowDialog'
import { WorldDialog } from './world/WorldDialog'

interface Props { name: PanelName; state: GameState; me: Player; onClose: () => void }

/** While somebody else's piece is on its way the money on the page waits for it, but shares are bought with what is there now. */
function Market({ state, me, onClose }: Omit<Props, 'name'>) {
  const now = useGame((s) => s.state)
  const live = now && state.turnId !== me.id ? now : state
  return <InvestorReports state={live} me={live.players.find(({ id }) => id === me.id) ?? me} onClose={onClose} />
}

export function OpenedPanel({ name, state, me, onClose }: Props) {
  switch (name) {
    case 'statement': return <Statement state={state} me={me} onClose={onClose} />
    case 'borrowing': return <Statement state={state} me={me} onClose={onClose} at="Borrowing" />
    case 'counting': return <Statement state={state} me={me} onClose={onClose} at="Counting on you" />
    case 'world': return <WorldDialog state={state} me={me} onClose={onClose} />
    case 'row': return <RowDialog state={state} onClose={onClose} />
    case 'passport': return <Passport state={state} me={me} onClose={onClose} />
    case 'investor': return <Market state={state} me={me} onClose={onClose} />
    case 'race': return <RaceDialog state={state} me={me} onClose={onClose} />
    case 'table': return <TableDialog state={state} myId={me.id} onClose={onClose} />
    case 'reputation': return <Reputation state={state} me={me} onClose={onClose} />
    case 'letters': return <LettersPanel me={me} onClose={onClose} />
    case 'landmarks': return <LandmarksDialog state={state} me={me} onClose={onClose} />
    case 'help': return <HowToPlay onClose={onClose} />
  }
}

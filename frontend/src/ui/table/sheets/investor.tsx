import { useGame } from '../../../net/store'
import { InvestorReports } from '../../investor/InvestorReports'
import { OldFrame } from '../../investor/OldFrame'
import { useOnTable } from '../onTable'
import type { SheetProps } from './props'

/** While somebody else's piece is on its way the money on the page waits for it, but shares are bought with what is there now. */
export function InvestorSheet({ state, me, onClose }: SheetProps) {
  const now = useGame((s) => s.state)
  const live = now && state.turnId !== me.id ? now : state
  const folder = <InvestorReports state={live} me={live.players.find(({ id }) => id === me.id) ?? me} onClose={onClose} />
  return useOnTable() ? folder : <OldFrame>{folder}</OldFrame>
}

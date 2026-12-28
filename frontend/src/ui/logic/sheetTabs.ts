import type { Player } from '../../net/protocol'
import { dearLoans } from './dearHindsight'
import { coverOf } from './insurance'
import { pensionHindsight } from './pension'

export type SheetTab = 'Accounts' | 'Cash' | 'Borrowing' | 'Pension and cover' | 'Reputation' | 'Looking back' | 'Counting on you' | 'Partner'

/** The parts of the balance sheet that have something in them for this player. */
export function sheetTabs(me: Player): SheetTab[] {
  const looksBack = dearLoans(me).length > 0 || coverOf(me).past.length > 0 || Boolean(me.pension && pensionHindsight(me.pension).length > 0)
  const rest: [SheetTab, boolean][] = me.ring === 'inner'
    ? [['Borrowing', true], ['Pension and cover', true]]
    : [['Reputation', Boolean(me.fame)], ['Looking back', looksBack]]
  const moved = me.cashMoves?.length ? ['Cash' as const] : []
  return ['Accounts', ...moved, ...rest.filter(([, wanted]) => wanted).map(([tab]) => tab), ...(me.relying?.length ? ['Counting on you' as const] : []), ...(me.partner ? ['Partner' as const] : [])]
}

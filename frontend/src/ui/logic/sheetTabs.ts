import type { Player } from '../../net/protocol'
import { dearLoans } from './dearHindsight'
import { coverOf } from './insurance'
import { pensionHindsight } from './pension'

/** The parts of the bank book. */
export type SheetTab = 'Accounts' | 'Cash' | 'Borrowing' | 'Pension and cover' | 'Looking back' | 'Partner'

/** Those that have something in them for this player. */
export function sheetTabs(me: Player): SheetTab[] {
  const looksBack = dearLoans(me).length > 0 || coverOf(me).past.length > 0 || Boolean(me.pension && pensionHindsight(me.pension).length > 0)
  const inGrind = me.ring === 'inner'
  const all: [SheetTab, boolean][] = [
    ['Accounts', true], ['Cash', Boolean(me.cashMoves?.length)], ['Borrowing', inGrind], ['Pension and cover', inGrind], ['Looking back', !inGrind && looksBack], ['Partner', Boolean(me.partner)],
  ]
  return all.filter(([, wanted]) => wanted).map(([tab]) => tab)
}

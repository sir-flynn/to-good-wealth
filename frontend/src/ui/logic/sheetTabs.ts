import type { GameState, Player } from '../../net/protocol'
import type { PanelName } from '../panels'
import { dearLoans } from './dearHindsight'
import { coverOf } from './insurance'
import { pensionHindsight } from './pension'

export type SheetTab = 'Accounts' | 'Your dream' | 'Cash' | 'Borrowing' | 'Pension and cover' | 'Reputation' | 'Looking back' | 'Counting on you' | 'Partner' | 'In court'

/**
 * The parts that have gone to a thing of their own on the table, and the sheet that has each of them now. Whoever brings the new home adds the tab here
 * in the same change. The lines stand apart so that two people can add theirs at once.
 */
export const MOVED: Partial<Record<SheetTab, PanelName>> = {
  // the picture of the dream
  'Your dream': 'dream',

  // what the plate says about a name
  Reputation: 'plate',

  // the court
  'In court': 'court',

  // who counts on you
  'Counting on you': 'counting',
}

/** The parts of the balance sheet that have something in them for this player. On the table, those that have moved are left out. */
export function sheetTabs(me: Player, { suits = [] }: Pick<GameState, 'suits'> = {}, onTable = false): SheetTab[] {
  const inCourt = Boolean(me.grounds?.length) || suits.some(({ fromId, toId }) => fromId === me.id || toId === me.id)
  const looksBack = dearLoans(me).length > 0 || coverOf(me).past.length > 0 || Boolean(me.pension && pensionHindsight(me.pension).length > 0)
  const rest: [SheetTab, boolean][] = me.ring === 'inner'
    ? [['Borrowing', true], ['Pension and cover', true]]
    : [['Your dream', Boolean(me.dreamLife)], ['Reputation', Boolean(me.fame)], ['In court', inCourt], ['Looking back', looksBack]]
  const moved = me.cashMoves?.length ? ['Cash' as const] : []
  const tabs: SheetTab[] = ['Accounts', ...moved, ...rest.filter(([, wanted]) => wanted).map(([tab]) => tab), ...(me.relying?.length ? ['Counting on you' as const] : []), ...(me.partner ? ['Partner' as const] : [])]
  return onTable ? tabs.filter((tab) => !MOVED[tab]) : tabs
}

import { createContext, useContext } from 'react'
import type { Player } from '../../net/protocol'
import type { IconName } from '../common/icons'
import type { SheetTab } from '../logic/sheetTabs'

/** The pages of the bank book. The first two lie side by side wherever there is room. */
export type PageName = 'Your money' | 'What you own' | 'Pension' | 'Cover' | Exclude<SheetTab, 'Accounts' | 'Pension and cover'>

const OF_TAB: Partial<Record<SheetTab, PageName[]>> = { Accounts: ['Your money'], 'Pension and cover': ['Pension', 'Cover'] }

/** In the order of their tabs. What has to do with money for later and for a bad day comes before the rest, as it is drawn. */
const ORDER: PageName[] = ['Your money', 'What you own', 'Pension', 'Cover', 'Borrowing', 'Cash']

/** The pages that hold these parts of the balance sheet. */
export function pagesOf(tabs: SheetTab[], { pension }: Pick<Player, 'pension'>): PageName[] {
  const pages = tabs.flatMap((tab) => OF_TAB[tab] ?? [tab as PageName]).filter((page) => page !== 'Pension' || pension)
  const place = (page: PageName) => { const at = ORDER.indexOf(page); return at < 0 ? ORDER.length : at }
  return pages.sort((a, b) => place(a) - place(b))
}

export const PICTURES: Record<PageName | 'Stock market', IconName> = {
  'Your money': 'kind:payday', 'What you own': 'kind:property', 'Stock market': 'kind:shares', Pension: 'kind:property', Cover: 'kind:problem', Borrowing: 'kind:bill', Cash: 'kind:payday',
  'Your dream': 'kind:dream', Reputation: 'kind:publicity', 'In court': 'kind:tax', 'Looking back': 'kind:craze', 'Counting on you': 'players', Partner: 'kind:meeting',
}

/** Turns to a page and, if it is named, goes to one part of it. */
export type GoToPage = (page: PageName, partId?: string) => void
export const PageContext = createContext<GoToPage>(() => {})
export const useGoToPage = () => useContext(PageContext)

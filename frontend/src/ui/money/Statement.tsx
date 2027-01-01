import type { ReactNode } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { bankOpen } from '../logic/loans'
import { sheetTabs, type SheetTab } from '../logic/sheetTabs'
import { PartnerDetail } from '../romance/PartnerDetail'
import { useAction } from '../turn/useAction'
import { Accounts } from './Accounts'
import { Book } from './Book'
import { Borrowing } from './Borrowing'
import { CashChanges } from './CashChanges'
import { Cover } from './Cover'
import { LookingBack } from './LookingBack'
import { Part } from '../table/Pages'
import { Spread } from './Page'
import { type PageName, pagesOf } from './pages'
import { Pension } from './Pension'

interface Props { state: GameState; me: Player; onClose: () => void; at?: SheetTab | PageName }

/** The bank book: a player's whole finances, from the two pages that matter most to what earlier choices came to. */
export function Statement({ state, me, onClose, at }: Props) {
  const { act, busy } = useAction()
  const canBank = bankOpen(state, me)
  const all = { state, me, act, busy }
  const contents: Record<PageName, () => ReactNode> = {
    'Your money': () => <Accounts {...all} onShowDream={onClose} />,
    'What you own': () => null, // the other half of the first
    Pension: () => <Pension {...all} />,
    Cover: () => <Cover {...all} canBank={canBank} />,
    Borrowing: () => <Borrowing {...all} canBank={canBank} />,
    Cash: () => <Spread left={<CashChanges moves={me.cashMoves ?? []} />} picture="kind:payday" />,
    'Looking back': () => <LookingBack me={me} />,
    Partner: () => me.partner && <Spread left={<Part title={`You and ${me.partner.name}`}><PartnerDetail me={me} partner={me.partner} /></Part>} picture="kind:meeting" />,
  }
  const pages = pagesOf(sheetTabs(me), me).map((name) => ({ name, label: name === 'Partner' && me.partner ? `You and ${me.partner.name}` : name, content: contents[name]() }))
  return <Book state={state} cash={me.cash} pages={pages} start={at === 'Accounts' ? 'Your money' : at as PageName} onClose={onClose} />
}

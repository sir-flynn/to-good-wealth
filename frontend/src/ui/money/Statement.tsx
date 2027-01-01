import type { ReactNode } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Column } from '../common/Column'
import { Dialog } from '../common/Dialog'
import { Tabs } from '../common/Tabs'
import { CourtRecord } from '../court/CourtRecord'
import { ReputationStory } from '../fame/ReputationStory'
import { DreamPage } from '../dream/DreamPage'
import { bankOpen } from '../logic/loans'
import { dreamOf } from '../logic/progress'
import { sheetTabs, type SheetTab } from '../logic/sheetTabs'
import { CountingOnYou } from '../relying/CountingOnYou'
import { PartnerDetail } from '../romance/PartnerDetail'
import { useOnTable } from '../table/onTable'
import { useAction } from '../turn/useAction'
import { Accounts } from './Accounts'
import { Borrowing } from './Borrowing'
import { CashChanges } from './CashChanges'
import { Headlines } from './Headlines'
import { LookingBack } from './LookingBack'
import { PensionAndCover } from './PensionAndCover'
import styles from './Statement.module.css'

interface Props { state: GameState; me: Player; onClose: () => void; at?: SheetTab }

/** A player's whole finances: the figures that matter most, then one part at a time. */
export function Statement({ state, me, onClose, at }: Props) {
  const { act, busy } = useAction()
  const onTable = useOnTable()
  const canBank = bankOpen(state, me)
  const dream = dreamOf(state, me)
  const parts: Record<SheetTab, () => ReactNode> = {
    Accounts: () => <Accounts state={state} me={me} act={act} busy={busy} />,
    Cash: () => <CashChanges moves={me.cashMoves ?? []} />,
    'Your dream': () => dream && me.dreamLife && <DreamPage dream={dream} life={me.dreamLife} onGo={onClose} />,
    Borrowing: () => <Borrowing state={state} me={me} canBank={canBank} act={act} busy={busy} />,
    'Pension and cover': () => <PensionAndCover state={state} me={me} canBank={canBank} act={act} busy={busy} />,
    Reputation: () => me.fame && <ReputationStory fame={me.fame} goodwill={me.goodwill} standing={me.standing} />,
    'In court': () => <CourtRecord state={state} me={me} />,
    'Looking back': () => <LookingBack me={me} />,
    'Counting on you': () => <CountingOnYou state={state} me={me} />,
    Partner: () => me.partner && <Column title={`You and ${me.partner.name}`}><PartnerDetail me={me} partner={me.partner} /></Column>,
  }
  return (
    <Dialog title="Your balance sheet" wide onClose={onClose}>
      <div className={styles.statement}>
        <Headlines state={state} me={me} onShowDream={onClose} />
        <Tabs label="Parts of your balance sheet" start={at} tabs={sheetTabs(me, state, onTable).map((name) => ({ name, content: parts[name]() }))} />
      </div>
    </Dialog>
  )
}

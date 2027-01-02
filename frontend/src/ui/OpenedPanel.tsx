import { type ReactNode, Suspense } from 'react'
import { PartBoundary } from '../PartBoundary'
import type { PanelName } from './panels'
import { BorrowingSheet } from './table/sheets/borrowing'
import { CountingSheet } from './table/sheets/counting'
import { CourtSheet } from './table/sheets/court'
import { DreamSheet } from './table/sheets/dream'
import { HelpSheet } from './table/sheets/help'
import { InvestorSheet } from './table/sheets/investor'
import { LandmarksSheet } from './table/sheets/landmarks'
import { LettersSheet } from './table/sheets/letters'
import { OwnedSheet } from './table/sheets/owned'
import { PassportSheet } from './table/sheets/passport'
import { PlateSheet } from './table/sheets/plate'
import type { SheetProps } from './table/sheets/props'
import { RaceSheet } from './table/sheets/race'
import { ReputationSheet } from './table/sheets/reputation'
import { RowSheet } from './table/sheets/row'
import { StatementSheet } from './table/sheets/statement'
import { TableSheet } from './table/sheets/table'
import { WorldSheet } from './table/sheets/world'

/** Each has a file of its own, so that whoever changes one opens no other. */
export const SHEETS: Record<PanelName, (props: SheetProps) => ReactNode> = {
  statement: StatementSheet,
  borrowing: BorrowingSheet,
  owned: OwnedSheet,
  counting: CountingSheet,
  court: CourtSheet,
  dream: DreamSheet,
  plate: PlateSheet,
  reputation: ReputationSheet,
  world: WorldSheet,
  row: RowSheet,
  passport: PassportSheet,
  investor: InvestorSheet,
  race: RaceSheet,
  table: TableSheet,
  letters: LettersSheet,
  landmarks: LandmarksSheet,
  help: HelpSheet,
}

export function OpenedPanel({ name, ...props }: SheetProps & { name: PanelName }) {
  const Sheet = SHEETS[name]
  return <PartBoundary problem="This did not load. Reload to see it. Your place is safe." onLeave={props.onClose}><Suspense><Sheet {...props} /></Suspense></PartBoundary>
}

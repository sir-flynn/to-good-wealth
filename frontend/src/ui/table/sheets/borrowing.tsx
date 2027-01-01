import { Statement } from '../../money/Statement'
import type { SheetProps } from './props'

export const BorrowingSheet = ({ state, me, onClose }: SheetProps) => <Statement state={state} me={me} onClose={onClose} at="Borrowing" />

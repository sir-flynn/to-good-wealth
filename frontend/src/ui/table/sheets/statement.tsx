import { Statement } from '../../money/Statement'
import type { SheetProps } from './props'

/** The bank book, at its first two pages. */
export const StatementSheet = ({ state, me, onClose }: SheetProps) => <Statement state={state} me={me} onClose={onClose} />
